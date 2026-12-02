export async function runPageAction(m) {
  const host = location.hostname;
  const configuration = {
    'chatgpt.com': {
      composer:[
        '#prompt-textarea',
        'textarea[name="prompt-textarea"]',
        'textarea[placeholder*="ChatGPT"]',
        '[contenteditable="true"][aria-label*="ChatGPT"]',
        '[contenteditable="true"][data-placeholder*="ChatGPT"]',
        '[role="textbox"][contenteditable="true"]',
        'form [contenteditable="true"]',
        'main [contenteditable="true"]',
        'main textarea'
      ],
      user:['[data-message-author-role="user"]'],
      answers:['[data-message-author-role="assistant"]'],
      send:['button[data-testid="send-button"]','#composer-submit-button',
        'button[aria-label="Send prompt"]','button[aria-label="Send message"]',
        'button[aria-label="傳送提示"]','button[aria-label="傳送訊息"]',
        'button[aria-label="发送消息"]'],
      stop:['button[data-testid="stop-button"]','button[aria-label="Stop generating"]','button[aria-label*="停止"]'],
      complete:['button[data-testid="copy-turn-action-button"]','button[aria-label*="Copy" i]','button[aria-label*="複製"]'],
      conversation:/^\/c\/[\w-]+$/,
      landing:/^\/?$/
    },
    'claude.ai': {
      composer:['.ProseMirror[contenteditable="true"]'],
      user:['[data-testid="user-message"]'],
      answers:['[data-testid="assistant-message"]','.font-claude-response'],
      send:['button[data-testid="send-button"]','button[aria-label="Send message"]','button[aria-label="Send Message"]','button[aria-label*="傳送"]'],
      stop:['button[aria-label="Stop response"]','button[data-testid="stop-button"]','button[aria-label*="停止"]'],
      complete:['button[data-testid*="copy" i]','button[aria-label*="Copy" i]','button[aria-label*="複製"]'],
      conversation:/^\/chat\/[\w-]+$/,
      landing:/^\/new\/?$/
    },
    'gemini.google.com': {
      composer:['rich-textarea [contenteditable="true"]'],
      user:['user-query .query-text','user-query .user-query-content','user-query'],
      answers:['model-response message-content','.model-response-text'],
      send:['button.send-button','button[aria-label^="Send" i]','button[aria-label*="傳送"]'],
      stop:['button.stop-button','button[aria-label*="Stop response" i]','button[aria-label*="停止"]'],
      complete:['copy-button','button[aria-label*="Copy" i]','button[aria-label*="複製"]'],
      conversation:/^(?:\/u\/\d+)?\/app\/[\w-]+$/,
      landing:/^(?:\/u\/\d+)?\/app\/?$/
    }
  };
  const config = configuration[host];
  if (!config) return {origin:location.origin,error:'目前位於不支援的網站'};
  const normal = text => (text || '').replace(/[\s\u200b]+/g,'');
  const visible = el => el.getClientRects().length>0;
  const roots=[document];
  for(let index=0;index<roots.length;index++) {
    for(const el of roots[index].querySelectorAll('*')) {
      if(el.shadowRoot)roots.push(el.shadowRoot);
    }
  }
  const query = selector => roots.flatMap(root=>[...root.querySelectorAll(selector)]);
  const first = selectors => selectors.flatMap(query).find(visible);
  function composer() {
    for(const selector of config.composer) {
      const candidates=query(selector).filter(visible).filter(el=>!el.disabled && el.getAttribute?.('aria-disabled')!=='true');
      if(candidates.length===1)return {element:candidates[0],selector};
      if(candidates.length>1) return {element:null,selector,ambiguous:true};
    }
    return {element:null,selector:null};
  }
  function list(selectors) {
    for (const selector of selectors) {
      const found=query(selector).filter(visible);
      if (found.length) return found;
    }
    return [];
  }
  function path() {
    let pathname=location.pathname;
    try {if(window.top.location.origin===location.origin)pathname=window.top.location.pathname;} catch {}
    const route=pathname.replace(/\/$/,'');
    if (config.conversation.test(route)) return route;
    if (config.landing.test(route)) return '';
    throw Error('分頁離開支援的聊天畫面');
  }
  function prepare() {
    const route=path(), input=composer().element;
    if (!input) throw Error('找不到輸入框，請登入官方聊天頁');
    if (normal(input.innerText || input.value)) throw Error('輸入框已有文字，請先清空');
    if (first(config.stop)) throw Error('這個分頁仍在回答，請等待完成');
    return {path:route};
  }
  async function send(m) {
    const original=prepare().path, input=composer().element;
    input.focus();
    if (input.tagName === 'TEXTAREA') {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,m.prompt);
      input.dispatchEvent(new Event('input',{bubbles:true}));
    } else if (!document.execCommand('insertText',false,m.prompt)) {
      throw Error('無法填入提示詞，請手動接管');
    }
    for (let i=0; i<40; i++) {
      await new Promise(resolve=>setTimeout(resolve,150));
      if (path() !== original || !input.isConnected || normal(input.innerText || input.value) !== normal(m.prompt)) {
        throw Error('輸入內容或對話已變更，請手動確認');
      }
      const button=first(config.send);
      if (button && !button.disabled && button.getAttribute('aria-disabled') !== 'true' && !first(config.stop)) {
        button.click();
        return {state:'sent'};
      }
    }
    throw Error('找不到可用的送出按鈕，提示詞已留在輸入框');
  }
  function completed(answer, anchor) {
    let group=answer;
    while (group && group !== document.body && !group.contains(anchor)) {
      if (config.complete.some(s=>group.querySelector(s))) return true;
      group=group.parentElement;
    }
    return false;
  }
  function poll(m) {
    const route=path();
    if (m.bound && route !== m.bound) throw Error('分頁切換了對話，請回到原對話後繼續讀回');
    const users=list(config.user), anchor=users.at(-1);
    if (!anchor || !normal(anchor.innerText).includes(m.job)) {
      if (users.some(el=>normal(el.innerText).includes(m.job))) throw Error('本回合後出現了另一則訊息，請手動接管');
      return {state:'waiting'};
    }
    const answers=list(config.answers);
    const answer=answers.filter(el=>(anchor.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING)).at(-1);
    if (!answer) return {state:'waiting',path:route};
    const text=answer.innerText.trim();
    if (first(config.stop)) return {state:'generating',path:route};
    if (text && completed(answer,anchor)) return {state:'candidate',path:route,text};
    return {state:'waiting',path:route};
  }
  try {
    let result;
    if (m.action==='prepare') result=prepare();
    else if (m.action==='probe') {
      const found=composer();
      result={ready:!!found.element,busy:!!first(config.stop),
        editorSelector:found.selector,ambiguous:!!found.ambiguous};
    }
    else if (m.action==='send') result=await send(m);
    else if (m.action==='poll') result=poll(m);
    else throw Error('未知操作');
    return {...result,origin:location.origin};
  } catch(error) {
    return {error:error.message,origin:location.origin};
  }
}
