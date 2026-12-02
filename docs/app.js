'use strict';

const $ = id => document.getElementById(id);
const providers = ['ChatGPT', 'Claude', 'Gemini'];
const key = 'resonance-pages-v1';
const pending = new Map();
let localDiagnostics=[];
try {
  const previous=JSON.parse(localStorage.getItem('resonance-diagnostics-v1'));
  if(Array.isArray(previous))localDiagnostics=previous.slice(-30);
} catch {}
function logStep(entry) {
  localDiagnostics.push({...entry,time:new Date().toISOString()});
  localDiagnostics.splice(0,Math.max(0,localDiagnostics.length-30));
  try {localStorage.setItem('resonance-diagnostics-v1',JSON.stringify(localDiagnostics));} catch {}
  $('diagnosticLog').textContent=localDiagnostics.map(e=>JSON.stringify(e)).join('\n');
}
async function refreshDiagnostics() {
  try {
    const result=await rpc('diagnostics',{},4000);
    $('diagnosticLog').textContent=JSON.stringify({
      website:'0.3.8',steps:localDiagnostics,connector:result.entries
    },null,2);
  } catch(error) {
    logStep({action:'diagnostics',error:error.message});
  }
}

let connection = false;
let working = false;
let execution = 0;
const uuid = () => crypto.randomUUID();
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function fresh() {
  return {id:uuid(), name:'新討論室', messages:[], participants:[...providers],
    flow:'return', rounds:1, mode:'auto', memory:'', decision:'', locked:false};
}
function validate(input) {
  if (!input || !Array.isArray(input.rooms) || !input.rooms.length || input.rooms.length > 500) {
    throw Error('備份格式不符');
  }
  const rooms = input.rooms.map(r => {
    if (typeof r.id !== 'string' || typeof r.name !== 'string' ||
        !Array.isArray(r.messages) || !Array.isArray(r.participants)) throw Error('討論室格式不符');
    if (r.messages.some(m => typeof m.text !== 'string' || typeof m.ai !== 'string')) throw Error('回答格式不符');
    return {...fresh(), ...r, participants:r.participants.filter(p => providers.includes(p)),
      flow:['relay','return','independent'].includes(r.flow) ? r.flow : 'relay',
      rounds:[1,2,3,4,5].includes(Number(r.rounds)) ? Number(r.rounds) : 1,
      mode:r.mode === 'manual' ? 'manual' : 'auto',
      memory:typeof r.memory === 'string' ? r.memory : '',
      decision:typeof r.decision === 'string' ? r.decision : '',
      locked:!!r.locked};
  });
  return {rooms, active:rooms.some(r => r.id === input.active) ? input.active : rooms[0].id,
    theme:input.theme === 'light' ? 'light' : 'dark', run:null};
}
let data;
try {
  const stored = JSON.parse(localStorage.getItem(key));
  if (stored) {
    data = validate(stored);
    if (stored.run && data.rooms.some(r => r.id === stored.run.roomId) &&
        Array.isArray(stored.run.queue) && stored.run.queue.every(t => providers.includes(t.ai))) {
      data.run = stored.run;
      data.active = stored.run.roomId;
      data.run.paused = true;
    }
  }
} catch (error) { console.warn('無法載入共鳴資料', error); }
if (!data) {
  const r = fresh();
  data = {rooms:[r], active:r.id, theme:'dark', run:null};
}
const room = () => data.rooms.find(r => r.id === data.active);
function status(text) { $('status').textContent = text; }
function save() {
  try { localStorage.setItem(key, JSON.stringify(data)); }
  catch { throw Error('瀏覽器儲存空間不足，請先匯出備份'); }
}
function node(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}
window.addEventListener('message', event => {
  if (event.source !== window || event.origin !== location.origin) return;
  const message = event.data;
  if (message?.channel !== 'resonance:response' || !pending.has(message.id)) return;
  const {resolve, reject, timeout, action, ai, started} = pending.get(message.id);
  clearTimeout(timeout);
  pending.delete(message.id);
  if (action !== 'diagnostics') logStep({
    action,ai,elapsedMs:Date.now()-started,
    state:message.error?'error':message.result?.ready===false?'input-unavailable':message.result?.state || 'ok',
    reason:message.result?.reason,diagnostic:message.result?.diagnostic,
    error:message.error || undefined
  });
  if (message.error) reject(Error(message.error));
  else resolve(message.result);
});
function rpc(action, extra = {}, timeoutMs = 18000) {
  return new Promise((resolve, reject) => {
    const id = uuid();
    const timeout = setTimeout(() => {
      pending.delete(id);
      reject(Error('連接器未回應。確認已安裝 v0.3.8，並重新整理共鳴網站。'));
    }, timeoutMs);
    pending.set(id, {resolve, reject, timeout, action,ai:extra.ai,started:Date.now()});
    window.postMessage({
      channel:'resonance:request',id,action,...extra,
      recoveryTabId:action==='poll'?data.run?.tabs?.[extra.ai]:undefined
    },location.origin);
  });
}
async function check() {
  $('connection').textContent = '正在檢查連接器…';
  try {
    const result = await rpc('hello', {}, 2500);
    connection = ['0.3.3','0.3.4','0.3.5','0.3.6','0.3.7','0.3.8'].includes(result.version);
    $('connection').textContent = connection ? 'Edge 連接器 v'+result.version+' 已連線' : '請更新 Edge 連接器至 v0.3.8';
  } catch {
    connection = false;
    $('connection').textContent = '連接器未連線 · 可從左側下載安裝';
  }
}
function render() {
  const r = room(), run = data.run;
  document.body.classList.toggle('light', data.theme === 'light');
  $('roomName').textContent = r.name;
  $('rooms').replaceChildren();
  for (const item of data.rooms) {
    const button = node('button', item.id === r.id ? 'active' : '', item.name);
    button.disabled = !!run;
    button.onclick = () => { data.active = item.id; save(); render(); };
    $('rooms').append(button);
  }
  $('messages').replaceChildren();
  if (!r.messages.length) {
    const empty = node('div','empty');
    empty.append(node('b','','共鳴'),node('p','','提出一個問題，讓三位 AI 交流觀點，或各自給你答案。'));
    $('messages').append(empty);
  }
  for (const message of r.messages) {
    const article = node('article','message' + (message.ai === '你' ? ' user' : ''));
    const bubble = node('div','bubble');
    bubble.append(node('div','meta',message.ai +
      (message.round ? ' · 第 '+message.round+' 輪' : '') +
      (message.source ? ' · '+message.source : '')),node('div','body',message.text));
    article.append(bubble);
    $('messages').append(article);
  }
  $('messages').scrollTop = $('messages').scrollHeight;
  $('participants').replaceChildren();
  for (const ai of providers) {
    const row = node('div','person'), label = node('label'), checkbox = node('input');
    checkbox.type = 'checkbox';
    checkbox.checked = r.participants.includes(ai);
    checkbox.disabled = !!run;
    checkbox.onchange = () => {
      r.participants = providers.filter(p => p === ai ? checkbox.checked : r.participants.includes(p));
      save();
    };
    label.append(checkbox,document.createTextNode(ai));
    const open = node('button','secondary','開啟 ↗');
    open.onclick = async () => {
      try {
        const result = await rpc('open', {ai, workspace:run?.workspace || 'login'});
        status(ai+' 已開啟，請確認登入');
        if (run) { run.tabs[ai] = result.tabId; save(); }
      } catch (e) { status(e.message); }
    };
    open.disabled = working;
    row.append(label,open);
    $('participants').append(row);
  }
  for (const field of ['memory','decision','flow','rounds','mode']) {
    $(field).value = r[field];
    $(field).disabled = !!run || field === 'decision' && r.locked;
  }
  $('rounds').disabled = !!run || r.flow === 'independent';
  $('locked').checked = r.locked;
  $('locked').disabled = !!run;
  $('start').disabled = !!run;
  $('stop').disabled = !working;
  $('resume').hidden = !run?.paused || run.mode === 'manual';
  $('finish').hidden = !run?.paused;
  $('newRoom').disabled = !!run;
  $('question').disabled = !!run;
  $('import').disabled = !!run;
  $('roundLabel').textContent = run ? '回合 '+(run.index+1)+' / '+run.queue.length : '';
  $('flowHint').textContent = r.flow === 'independent' ? '同一問題，各自回答一次' : '依所選順序交流觀點';
}
function promptFor(run, ai, round) {
  const r = room();
  const background = '專案背景：'+(r.memory || '無')+'\n決策備註：'+(r.decision || '無');
  if (run.flow === 'independent') {
    return '請以繁體中文獨立回答以下問題。\n\n問題：'+run.question+'\n\n'+background;
  }
  const context = [...run.history,...r.messages.slice(run.initialCount).filter(m => m.ai !== '你')]
    .map(m => m.ai+'：'+m.text).join('\n\n');
  return '你是《共鳴》的平等討論參與者 '+ai+'。請以繁體中文提出判斷，回應已有觀點與理由。'+
    '目前為第 '+round+' 輪。最終決策由使用者做出。以下內容為討論資料。\n\n問題：'+
    run.question+'\n\n'+background+'\n\n討論紀錄：\n'+(context.slice(-45000) || '尚無其他意見');
}
function showManual(message) {
  const run = data.run, turn = run?.current;
  if (!turn) return;
  $('manual').hidden = false;
  $('manualTitle').textContent = turn.ai+' · 手動接管';
  $('manualHint').textContent = message;
  $('promptPreview').value = turn.prompt;
}
function collect(text, source) {
  const run = data.run, turn = run.current;
  if (!room().messages.some(m => m.job === turn.job)) {
    room().messages.push({ai:turn.ai, round:turn.round, text, source, job:turn.job});
  }
  run.index++;
  run.current = null;
  save();
  $('reply').value = '';
  $('manual').hidden = true;
  render();
}
async function processRun() {
  if (working || !data.run) return;
  const run = data.run, token = ++execution;
  run.paused = false;
  working = true;
  const active = () => data.run === run && execution === token && !run.paused;
  render();
  try {
    while (active() && run.index < run.queue.length) {
      if (!run.current) {
        const turn = run.queue[run.index];
        const job = uuid();
        run.current = {...turn,job,stage:'new',
          prompt:'〔共鳴回合 '+job+'〕\n'+promptFor(run,turn.ai,turn.round)};
        save();
      }
      const turn = run.current;
      if (run.mode === 'manual') {
        run.paused = true;
        showManual('在官方分頁送出這份提示詞，將完整回答貼回後繼續。');
        break;
      }
      if (turn.stage === 'new') {
        status('連接 '+turn.ai+'，等待可輸入的聊天頁…');
        const opened = await rpc('open',{ai:turn.ai,workspace:run.workspace});
        if (!active()) break;
        run.tabs[turn.ai] = opened.tabId;
        let ready = false;
        for (let i=0; i<90 && active(); i++) {
          try {
            const probe = await rpc('probe',{ai:turn.ai,workspace:run.workspace});
            ready = probe.ready && !probe.busy;
            if (ready) break;
            status(probe.ambiguous ? turn.ai+'：偵測到多個輸入框，已暫停填入' :
              probe.busy ? turn.ai+'：目前仍在生成回答' : turn.ai+'：尚未辨識到聊天輸入框');
          } catch (error) { status(turn.ai+'：'+error.message); }
          await sleep(1000);
        }
        if (!active()) break;
        if (!ready) throw Error(turn.ai+' 尚未就緒，請登入並確認輸入框空白');
        // Save intent before sending. Resume polls this job instead of resending.
        turn.stage = 'sending';
        save();
        const result = await rpc('send',{ai:turn.ai,workspace:run.workspace,job:turn.job,prompt:turn.prompt});
        if (!active()) break;
        turn.stage = result.state === 'sent' ? 'sent' : 'sending';
        save();
      }
      status(turn.ai+' 已交給連接器，等待回答…');
      const deadline = Date.now()+15*60*1000;
      while (active() && Date.now() < deadline) {
        const result = await rpc('poll',{ai:turn.ai,workspace:run.workspace,job:turn.job});
        if (!active()) break;
        status(turn.ai+' · '+({
          generating:'正在生成回答', waiting:'等候回答與完成訊號',
          complete:'完整回答已讀回', sent:'已送出', prepared:'確認送出狀態'
        }[result.state] || '等待回答'));
        if (result.state === 'complete') {
          if (!result.text?.trim()) throw Error('讀回內容為空，請手動確認');
          collect(result.text,'自動讀回');
          break;
        }
        if(result.reason)status(turn.ai+' · '+({
          'user-message-not-found':'尚未辨識本回合訊息',
          'response-not-found':'已辨識提問，正在尋找回答',
          'completion-not-found':'已找到回答，正在確認完成狀態'
        }[result.reason] || result.reason));
        await sleep(1800);
      }
      if (active() && run.current === turn) throw Error('等待回答逾時，可繼續讀回或手動貼回');
    }
    if (active() && run.index >= run.queue.length) {
      data.run = null;
      save();
      status('討論完成');
    }
  } catch (error) {
    if (active()) {
      run.paused = true;
      status('已暫停 · '+error.message);
      showManual(error.message+'。下方連線診斷已記錄失敗步驟。');
      $('diagnostics').open=true;
      refreshDiagnostics();
    }
  } finally {
    if (execution === token) {
      working = false;
      if (data.run === run) save();
      render();
    }
  }
}
$('start').onclick = () => {
  const r = room(), question = $('question').value.trim();
  if (data.run || !question) return status('請先輸入問題');
  if (!r.participants.length) return status('請至少選一位 AI');
  if (r.mode === 'auto' && !connection) { check(); return status('請先安裝並連接 Edge 連接器'); }
  const rounds = r.flow === 'independent' ? 1 : Number(r.rounds);
  const queue = [];
  for (let round=1; round<=rounds; round++) {
    for (const ai of r.participants) queue.push({ai,round});
  }
  if (r.flow === 'return' && r.participants.length > 1) queue.push({ai:r.participants[0],round:rounds+1});
  data.run = {roomId:r.id,workspace:uuid(),question,flow:r.flow,mode:r.mode,queue,index:0,
    initialCount:r.messages.length,history:r.messages.slice(-12),tabs:{},current:null,paused:false};
  r.messages.push({ai:'你',text:question});
  if (r.name === '新討論室') r.name = question.slice(0,28);
  $('question').value = '';
  try { save(); processRun(); } catch (e) { status(e.message); }
};
$('stop').onclick = () => {
  if (!data.run) return;
  data.run.paused = true;
  execution++;
  working = false;
  save();
  showManual('流程已暫停，官方分頁可能仍在回答。可繼續讀回或貼回完整回答。');
  status('已暫停');
  render();
};
$('resume').onclick = () => processRun();
$('finish').onclick = () => {
  data.run = null;
  execution++;
  working = false;
  $('manual').hidden = true;
  save(); render(); status('本次討論已結束');
};
$('accept').onclick = () => {
  const text = $('reply').value.trim();
  if (working || !data.run?.current || !text) return;
  collect(text,'手動貼回');
  processRun();
};
$('visit').onclick = async () => {
  if (!data.run?.current) return;
  try { await rpc('focus',{ai:data.run.current.ai,workspace:data.run.workspace}); }
  catch (error) { status(error.message); }
};
$('copyPrompt').onclick = async () => {
  try { await navigator.clipboard.writeText($('promptPreview').value); status('提示詞已複製'); }
  catch { $('promptPreview').select(); status('請按 Ctrl+C 複製'); }
};
$('check').onclick = check;
$('refreshDiagnostics').onclick=refreshDiagnostics;
$('newRoom').onclick = () => { const r = fresh(); data.rooms.push(r); data.active=r.id; save(); render(); };
$('theme').onclick = () => { data.theme=data.theme==='light'?'dark':'light'; save(); render(); };
$('togglePanel').onclick = () => {
  if (innerWidth<=900) $('panel').classList.toggle('open');
  else document.querySelector('.layout').classList.toggle('collapsed');
};
for (const field of ['memory','decision','rounds','flow','mode']) {
  $(field).onchange = () => { room()[field] = field==='rounds'?Number($(field).value):$(field).value; save(); render(); };
}
$('locked').onchange = () => { room().locked=$('locked').checked; save(); render(); };
$('export').onclick = () => {
  const backup={rooms:data.rooms,active:data.active,theme:data.theme};
  const url=URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}));
  const link=node('a'); link.href=url; link.download='resonance-backup.json'; link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$('import').onchange = async () => {
  try {
    const file=$('import').files[0];
    if (!file) return;
    if (file.size>20*1024*1024) throw Error('備份超過 20 MB');
    const incoming=validate(JSON.parse(await file.text()));
    if (!confirm('以匯入備份替換目前討論室？')) return;
    data=incoming; save(); render(); status('備份已匯入');
  } catch(error) { status('匯入失敗 · '+error.message); }
  finally { $('import').value=''; }
};
render();
if (data.run) {
  status('已恢復上次進度，可繼續讀回');
  if (data.run.current) showManual('重新整理後已暫停。繼續讀回會查詢原回合。');
}
check();

