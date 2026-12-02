import {runPageAction} from './page-driver.js';

const SITE = 'https://fyleo989-pixel.github.io/resonance-studio/';
const urls = {
  ChatGPT:'https://chatgpt.com/',
  Claude:'https://claude.ai/new',
  Gemini:'https://gemini.google.com/app'
};
const locks = new Map();
chrome.action.onClicked.addListener(() => chrome.tabs.create({url:SITE}));
function dashboard(sender) {
  if (sender.frameId !== 0 || !sender.tab) throw Error('僅接受共鳴主頁的請求');
  const url = new URL(sender.url);
  if (url.origin !== new URL(SITE).origin || !url.pathname.startsWith(new URL(SITE).pathname)) {
    throw Error('此網站尚未配對');
  }
}
async function get(key) { return (await chrome.storage.session.get(key))[key]; }
async function put(key, value) { await chrome.storage.session.set({[key]:value}); }
function serial(key, action) {
  const before = locks.get(key) || Promise.resolve();
  const result = before.catch(()=>{}).then(action);
  locks.set(key,result);
  result.finally(() => { if (locks.get(key) === result) locks.delete(key); }).catch(()=>{});
  return result;
}
async function aiTab(key, ai, open) {
  const saved = await get(key);
  if (saved) {
    let tab;
    try {
      tab = await chrome.tabs.get(saved);
    } catch (error) {
      throw Error('原 AI 分頁已關閉（'+error.message+'），請結束本次後開始新討論');
    }
    // The session mapping binds this tab to its dashboard. openerTabId is
    // browser-managed metadata and can change without changing that binding.
    const address = tab.url || tab.pendingUrl;
    if (address && new URL(address).origin !== new URL(urls[ai]).origin) {
      throw Error('AI 分頁目前位於 '+new URL(address).origin+'，請回到 '+urls[ai]);
    }
    return tab;
  }
  if (!open) throw Error('找不到原 AI 分頁，請手動接管');
  const tab = await chrome.tabs.create({url:urls[ai],active:true,openerTabId:Number(key.split(':')[1])});
  await put(key,tab.id);
  return tab;
}
async function message(tabId, payload, expectedOrigin) {
  try {
    // Chrome serializes this self-contained function. Each call performs the
    // operation and returns its result within the same execution context.
    const savedFrame=await get('driver-frame:'+tabId);
    const discovery=['probe','recover'].includes(payload.action);
    const target=discovery ? {tabId,allFrames:true} :
      {tabId,frameIds:[savedFrame ?? 0]};
    const results = await chrome.scripting.executeScript({
      target,
      func:runPageAction,
      args:[payload]
    });
    const eligible=results.filter(item=>item.result?.origin===expectedOrigin);
    let selected;
    if(discovery) {
      const ready=eligible.filter(item=>payload.action==='recover'?item.result.matched:item.result.ready);
      if(ready.length>1)throw Error('偵測到多個輸入框框架，請只保留一個聊天輸入畫面');
      selected=ready[0] || eligible.find(item=>item.frameId===0) || eligible[0];
      if(ready.length===1)await put('driver-frame:'+tabId,selected.frameId);
    } else selected=eligible.find(item=>item.frameId===(savedFrame ?? 0));
    const response=selected?.result;
    if (!response) {
      const frames = Array.isArray(results) ? results.map(item=>({
        frameId:item.frameId ?? null,
        keys:Object.keys(item),
        resultType:typeof item.result,
        error:item.error ? String(item.error.message || item.error).slice(0,200) : null
      })) : {type:typeof results};
      throw Error('[SCRIPT_RESULT_MISSING] '+JSON.stringify(frames));
    }
    if (response.origin !== expectedOrigin) throw Error('AI 分頁已離開預期的官方網站');
    if (response.error) throw Error(response.error);
    return response;
  } catch(error) {
    if (/Cannot access|Missing host permission|Cannot read properties/i.test(error.message)) {
      throw Error('連接器無法存取這個 AI 網站，請在 Edge 擴充功能的網站存取權允許該網站（'+error.message+'）');
    }
    throw error;
  }
}
async function handle(m, sender) {
  dashboard(sender);
  if (m.action === 'hello') return {version:chrome.runtime.getManifest().version,build:'single-execution-diagnostics'};
  if (m.action === 'diagnostics') return {entries:await get('diagnostics:'+sender.tab.id) || []};
  if (!Object.hasOwn(urls,m.ai) || !/^[\w-]{1,80}$/.test(m.workspace || '')) throw Error('回合參數不符');
  const scope = 'tab:'+sender.tab.id+':'+m.workspace+':'+m.ai;
  return serial(scope,async () => {
    const expectedOrigin = new URL(urls[m.ai]).origin;
    if(m.action==='poll' && /^[\w-]{1,80}$/.test(m.job || '')) {
      const previousTab=await get(scope);
      const jobKey='job:'+sender.tab.id+':'+m.job;
      const previousJob=await get(jobKey);
      if(!previousTab || !previousJob) {
        const tabId=previousTab ?? m.recoveryTabId;
        if(!Number.isInteger(tabId) || tabId<=0)throw Error('缺少原回合分頁，請手動貼回答案');
        const tab=await chrome.tabs.get(tabId);
        const address=tab.url || tab.pendingUrl;
        if(address && new URL(address).origin!==expectedOrigin)throw Error('原回合分頁已離開官方網站');
        const proof=await message(tabId,{action:'recover',job:m.job},expectedOrigin);
        if(!proof.matched)throw Error('原分頁找不到這個回合，已保留暫停狀態');
        if(previousJob && previousJob.scope!==scope)throw Error('回合歸屬不符');
        await put(scope,tabId);
        await put(jobKey,previousJob || {
          scope,tabId,original:proof.path,bound:proof.path,state:'sent',
          started:Date.now(),text:'',stableSince:0
        });
      }
    }
    const tab = await aiTab(scope,m.ai,m.action === 'open');
    if (m.action === 'open') return {tabId:tab.id};
    if (m.action === 'focus') {
      await chrome.tabs.update(tab.id,{active:true});
      await chrome.windows.update(tab.windowId,{focused:true});
      return {ok:true};
    }
    if (m.action === 'probe') return message(tab.id,{action:'probe'},expectedOrigin);
    if (!/^[\w-]{1,80}$/.test(m.job || '')) throw Error('回合識別碼不符');
    const jobKey = 'job:'+sender.tab.id+':'+m.job;
    if (m.action === 'send') {
      if (typeof m.prompt !== 'string' || m.prompt.length > 100000 || !m.prompt.includes('〔共鳴回合 '+m.job+'〕')) {
        throw Error('提示詞格式不符');
      }
      const existing = await get(jobKey);
      if (existing) {
        if (existing.tabId !== tab.id || existing.scope !== scope) throw Error('回合歸屬不符');
        return {state:existing.state};
      }
      const prepared = await message(tab.id,{action:'prepare'},expectedOrigin);
      // Persist before invoking the page. A retry of the same job only polls.
      const job = {scope,tabId:tab.id,original:prepared.path,bound:prepared.path,
        state:'prepared',started:Date.now(),text:'',stableSince:0};
      await put(jobKey,job);
      try {
        await message(tab.id,{action:'send',job:m.job,prompt:m.prompt},expectedOrigin);
        job.state='sent';
        await put(jobKey,job);
      } catch(error) {
        job.error=error.message;
        await put(jobKey,job);
        throw error;
      }
      return {state:job.state};
    }
    if (m.action === 'poll') {
      const job = await get(jobKey);
      if (!job || job.scope !== scope || job.tabId !== tab.id) throw Error('原回合連線已遺失，請手動貼回答案');
      if (job.state === 'complete') return {state:'complete',text:job.text};
      const result = await message(tab.id,{action:'poll',job:m.job,bound:job.bound},expectedOrigin);
      if (result.path && !job.bound) job.bound=result.path;
      if (result.text !== job.text || result.state !== 'candidate') {
        job.stableSince=Date.now();
      }
      job.text=result.text || '';
      if (result.state === 'candidate' && job.text && Date.now()-job.stableSince >= 5000) {
        job.state='complete';
        await put(jobKey,job);
        return {state:'complete',text:job.text};
      }
      await put(jobKey,job);
      if (job.error && result.state === 'waiting') throw Error(job.error);
      return {state:result.state === 'candidate' ? 'waiting' : result.state,reason:result.reason,diagnostic:result.diagnostic};
    }
    throw Error('未知操作');
  });
}
async function record(sender, message, started, result, error) {
  if (message.action === 'diagnostics') return;
  try {
    dashboard(sender);
    const key='diagnostics:'+sender.tab.id;
    await serial(key,async()=>{
      const entries=await get(key) || [];
      entries.push({
        time:new Date().toISOString(),
        version:chrome.runtime.getManifest().version,
        action:message.action,
        ai:Object.hasOwn(urls,message.ai) ? message.ai : null,
        reason:result?.reason,
        diagnostic:result?.diagnostic,
        elapsedMs:Date.now()-started,
        editorSelector:message.action==='probe' ? result?.editorSelector : undefined,
        ambiguous:message.action==='probe' ? result?.ambiguous : undefined,
        state:error ? 'error' : result?.state || (result?.ready === false ? 'input-unavailable' : 'ok'),
        error:error ? String(error.message).slice(0,1500) : null
      });
      await put(key,entries.slice(-50));
    });
  } catch {}
}
chrome.runtime.onMessage.addListener((m,sender,reply) => {
  const started=Date.now();
  handle(m,sender).then(
    async result=>{await record(sender,m,started,result,null);reply({result});},
    async error=>{await record(sender,m,started,null,error);reply({error:error.message});}
  );
  return true;
});

