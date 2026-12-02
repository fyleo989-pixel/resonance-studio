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
      answers:['[data-message-author-role="assistant"]','[data-testid="assistant-message"]','[data-role="assistant"]'],
      send:['button[data-testid="send-button"]','#composer-submit-button',
        'button[aria-label="Send prompt"]','button[aria-label="Send message"]',
        'button[aria-label="傳送提示"]','button[aria-label="傳送訊息"]',
        'button[aria-label="发送消息"]',
        'button[aria-label="Send" i]','button[aria-label="傳送"]',
        'button[aria-label="送出"]','button[aria-label="发送"]',
        'button[title="Send" i]','button[title="傳送"]',
        'button[data-testid="composer-send-button"]'],
      stop:['button[data-testid="stop-button"]','button[aria-label="Stop generating"]','button[aria-label*="停止"]'],
      complete:['button[data-testid="copy-turn-action-button"]','button[aria-label*="Copy" i]','button[aria-label*="複製"]'],
      conversation:/^(?:\/g\/[^/]+)?\/c\/[\w-]+$/,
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
  function inputText(input) {
    return typeof input.value==='string' ? input.value : input.innerText || '';
  }
  function prepare() {
    const route=path(), input=composer().element;
    if (!input) throw Error('找不到輸入框，請登入官方聊天頁');
    if (normal(inputText(input))) throw Error('輸入框已有文字，請先清空');
    if (first(config.stop)) throw Error('這個分頁仍在回答，請等待完成');
    return {path:route};
  }
  async function confirmSubmitted(m) {
    for(let i=0;i<40;i++) {
      await new Promise(resolve=>setTimeout(resolve,150));
      const latest=list(config.user).at(-1);
      if(latest && normal(latest.innerText).includes(m.job))return {state:'sent'};
      const field=composer().element;
      if(first(config.stop) && (!field || !normal(inputText(field))))return {state:'sent'};
    }
    throw Error('[SUBMIT_UNCONFIRMED] 已嘗試送出，尚未確認頁面接受；請查看官方分頁，避免重複送出');
  }
  async function send(m) {
    const original=prepare().path, input=composer().element;
    input.focus();
    if (input.tagName === 'TEXTAREA') {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,m.prompt);
      input.dispatchEvent(new InputEvent('input',{
        bubbles:true,composed:true,inputType:'insertText',data:m.prompt
      }));
    } else if (!document.execCommand('insertText',false,m.prompt)) {
      throw Error('無法填入提示詞，請手動接管');
    }
    let sawInput=false;
    let sawEmpty=false;
    let sawButton=false;
    for (let i=0; i<40; i++) {
      await new Promise(resolve=>setTimeout(resolve,150));
      if(path()!==original)throw Error('[CONVERSATION_CHANGED] 填入後對話網址改變，已暫停送出');
      // React may replace the editor during its input handler.
      const found=composer();
      if(found.ambiguous)throw Error('[COMPOSER_AMBIGUOUS] 填入後出現多個輸入框，已暫停送出');
      const currentInput=found.element;
      if(!currentInput || !currentInput.isConnected)continue;
      sawInput=true;
      const actual=normal(inputText(currentInput));
      const expected=normal(m.prompt);
      if(!actual){sawEmpty=true;continue;}
      if(actual!==expected) {
        throw Error('[INPUT_TEXT_CHANGED] 填入後內容核對不符（預期 '+expected.length+' 字元，實際 '+actual.length+' 字元）');
      }
      sawEmpty=false;
      const button=first(config.send) || currentInput.form?.querySelector('button[type="submit"],input[type="submit"]');
      sawButton=!!button;
      if (button && !button.disabled && button.getAttribute('aria-disabled') !== 'true' && !first(config.stop)) {
        button.click();
        return confirmSubmitted(m);
      }
    }
    if(!sawInput)throw Error('[COMPOSER_MISSING] 填入後輸入框消失，已暫停送出');
    if(sawEmpty)throw Error('[INPUT_VALUE_RESET] 頁面將填入內容清空，已暫停送出');
    if(sawButton || first(config.stop))throw Error('[SEND_DISABLED] 送出按鈕尚未啟用，提示詞已留在輸入框');
    const liveInput=composer().element;
    if(path()!==original || !liveInput || normal(inputText(liveInput))!==normal(m.prompt)) {
      throw Error('[INPUT_TEXT_CHANGED] 送出前內容再次改變，已暫停送出');
    }
    liveInput.focus();
    if(liveInput.form && typeof liveInput.form.requestSubmit==='function') {
      liveInput.form.requestSubmit();
    } else {
      liveInput.dispatchEvent(new KeyboardEvent('keydown',{
        key:'Enter',code:'Enter',keyCode:13,which:13,
        bubbles:true,cancelable:true,composed:true
      }));
      liveInput.dispatchEvent(new KeyboardEvent('keyup',{
        key:'Enter',code:'Enter',keyCode:13,which:13,
        bubbles:true,cancelable:true,composed:true
      }));
    }
    return confirmSubmitted(m);
  }

  function completed(answer) {
    let group=answer;
    while(group && group!==document.body) {
      const controls=group.querySelectorAll(config.complete.join(','));
      for(const control of controls) {
        if(answer.compareDocumentPosition(control)&Node.DOCUMENT_POSITION_FOLLOWING)return true;
      }
      group=group.parentElement;
    }
    return false;
  }
  function poll(m) {
    const route=path();
    if(m.bound && route!==m.bound)throw Error('分頁切換了對話，請回到原對話後繼續讀回');
    const users=list(config.user),anchor=users.at(-1);
    const matched=!!anchor && normal(anchor.innerText).includes(m.job);
    const answers=list(config.answers);
    const diagnostic={matched,userCount:users.length,answerCount:answers.length};
    if(!matched) {
      if(users.some(el=>normal(el.innerText).includes(m.job)))throw Error('本回合後出現了另一則訊息，請手動接管');
      return {state:'waiting',reason:'user-message-not-found',diagnostic};
    }
    const answer=answers.filter(el=>(anchor.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING)).at(-1);
    if(!answer)return {state:'waiting',path:route,reason:'response-not-found',diagnostic};
    const text=answer.innerText.trim();
    if(first(config.stop))return {state:'generating',path:route,diagnostic};
    const complete=completed(answer);
    diagnostic.completionFound=complete;
    if(text && complete)return {state:'candidate',path:route,text,diagnostic};
    return {state:'waiting',path:route,reason:'completion-not-found',diagnostic};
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
    else if (m.action==='recover') {
      const latest=list(config.user).at(-1);
      result={matched:!!latest && normal(latest.innerText).includes(m.job),path:path()};
    }
    else throw Error('未知操作');
    return {...result,origin:location.origin};
  } catch(error) {
    return {error:error.message,origin:location.origin};
  }
}

