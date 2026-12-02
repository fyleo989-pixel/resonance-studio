'use strict';

const $ = id => document.getElementById(id);
const providers = ['ChatGPT', 'Claude', 'Gemini'];
const key = 'resonance-pages-v1';
const pending = new Map();
let localDiagnostics = [];
try {
  const previous = JSON.parse(localStorage.getItem('resonance-diagnostics-v1'));
  if (Array.isArray(previous)) localDiagnostics = previous.slice(-30);
} catch {}
function logStep(entry) {
  localDiagnostics.push({...entry, time: new Date().toISOString()});
  localDiagnostics.splice(0, Math.max(0, localDiagnostics.length - 30));
  try { localStorage.setItem('resonance-diagnostics-v1', JSON.stringify(localDiagnostics)); } catch {}
  $('diagnosticLog').textContent = localDiagnostics.map(e => JSON.stringify(e)).join('\n');
}
async function refreshDiagnostics() {
  try {
    const result = await rpc('diagnostics', {}, 4000);
    $('diagnosticLog').textContent = JSON.stringify({
      website: '0.4.0', steps: localDiagnostics, connector: result.entries
    }, null, 2);
  } catch (error) {
    logStep({action: 'diagnostics', error: error.message});
  }
}

let connection = false;
let connectorVersion = '';
let working = false;
let execution = 0;
let draftUrls = [];
let draftImages = [];
let draggingAi = null;

const uuid = () => crypto.randomUUID();
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function normalizeOrder(order, participants) {
  const seen = new Set();
  const merged = [];
  for (const list of [order, participants, providers]) {
    if (!Array.isArray(list)) continue;
    for (const p of list) {
      if (providers.includes(p) && !seen.has(p)) {
        seen.add(p);
        merged.push(p);
      }
    }
  }
  return merged;
}

function fresh() {
  return {
    id: uuid(), name: '新討論室', messages: [],
    order: [...providers], participants: [...providers],
    flow: 'return', rounds: 1, mode: 'auto', memory: '', decision: '', locked: false
  };
}
function validate(input) {
  if (!input || !Array.isArray(input.rooms) || !input.rooms.length || input.rooms.length > 500) {
    throw Error('備份格式不符');
  }
  const rooms = input.rooms.map(r => {
    if (typeof r.id !== 'string' || typeof r.name !== 'string' ||
        !Array.isArray(r.messages) || !Array.isArray(r.participants)) throw Error('討論室格式不符');
    if (r.messages.some(m => typeof m.text !== 'string' || typeof m.ai !== 'string')) throw Error('回答格式不符');
    const order = normalizeOrder(r.order, r.participants);
    const chosen = new Set(r.participants.filter(p => providers.includes(p)));
    const participants = order.filter(p => chosen.has(p));
    return {
      ...fresh(), ...r, order, participants,
      flow: ['relay', 'return', 'independent'].includes(r.flow) ? r.flow : 'relay',
      rounds: [1, 2, 3, 4, 5].includes(Number(r.rounds)) ? Number(r.rounds) : 1,
      mode: r.mode === 'manual' ? 'manual' : 'auto',
      memory: typeof r.memory === 'string' ? r.memory : '',
      decision: typeof r.decision === 'string' ? r.decision : '',
      locked: !!r.locked
    };
  });
  return {
    rooms, active: rooms.some(r => r.id === input.active) ? input.active : rooms[0].id,
    theme: input.theme === 'light' ? 'light' : 'dark', run: null
  };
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
  data = {rooms: [r], active: r.id, theme: 'dark', run: null};
}
const room = () => data.rooms.find(r => r.id === data.active);
function status(text) { $('status').textContent = text; }
function save() {
  try { localStorage.setItem(key, JSON.stringify(data)); }
  catch { throw Error('瀏覽器儲存空間不足，請先匯出備份或減少附圖'); }
}
function node(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}
async function copyText(text, successMsg = '已複製到剪貼簿') {
  if (!text) return status('目前沒有可複製的內容');
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      status(successMsg);
      return;
    }
  } catch {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove?.();
    status(successMsg);
  } catch {
    status('複製失敗，請手動選取文字按 Ctrl+C');
  }
}

window.addEventListener('message', event => {
  if (event.source !== window || event.origin !== location.origin) return;
  const message = event.data;
  if (message?.channel !== 'resonance:response' || !pending.has(message.id)) return;
  const {resolve, reject, timeout, action, ai, started} = pending.get(message.id);
  clearTimeout(timeout);
  pending.delete(message.id);
  if (action !== 'diagnostics') logStep({
    action, ai, elapsedMs: Date.now() - started,
    state: message.error ? 'error' : message.result?.ready === false ? 'input-unavailable' : message.result?.state || 'ok',
    reason: message.result?.reason, diagnostic: message.result?.diagnostic,
    error: message.error || undefined
  });
  if (message.error) reject(Error(message.error));
  else resolve(message.result);
});
function rpc(action, extra = {}, timeoutMs = 18000) {
  return new Promise((resolve, reject) => {
    const id = uuid();
    const timeout = setTimeout(() => {
      pending.delete(id);
      reject(Error('連接器未回應。確認已安裝 v0.4.0，並重新整理共鳴網站。'));
    }, timeoutMs);
    pending.set(id, {resolve, reject, timeout, action, ai: extra.ai, started: Date.now()});
    window.postMessage({
      channel: 'resonance:request', id, action, ...extra,
      recoveryTabId: action === 'poll' ? data.run?.tabs?.[extra.ai] : undefined
    }, location.origin);
  });
}
async function check() {
  $('connection').textContent = '正在檢查連接器…';
  try {
    const result = await rpc('hello', {}, 2500);
    connectorVersion = result.version || '';
    connection = ['0.3.3', '0.3.4', '0.3.5', '0.3.6', '0.3.7', '0.3.8', '0.4.0'].includes(connectorVersion);
    if (connection && connectorVersion !== '0.4.0') {
      $('connection').textContent = 'Edge 連接器 v' + connectorVersion + ' 已連線（建議更新至 v0.4.0 支援網站擷取與圖片）';
    } else {
      $('connection').textContent = connection ? 'Edge 連接器 v' + connectorVersion + ' 已連線' : '請更新 Edge 連接器至 v0.4.0';
    }
  } catch {
    connection = false;
    connectorVersion = '';
    $('connection').textContent = '連接器未連線 · 可從左側下載安裝';
  }
}

function renderAttachments() {
  const box = $('attachments');
  if (!box) return;
  box.replaceChildren();
  const hasAny = draftUrls.length > 0 || draftImages.length > 0;
  box.hidden = !hasAny;
  if (!hasAny) return;
  for (let i = 0; i < draftUrls.length; i++) {
    const item = draftUrls[i];
    const chip = node('div', 'att-chip');
    const title = node('span', '', '🌐 ' + (item.title || item.url));
    title.title = item.url;
    const badge = node('small', '', item.fetching ? '擷取中…' : item.fetched ? '已擷取 ' + item.text.length + ' 字' : '附網址');
    const remove = node('button', 'att-remove', '×');
    remove.type = 'button';
    remove.title = '移除網站';
    remove.disabled = !!data.run;
    remove.onclick = () => { draftUrls.splice(i, 1); renderAttachments(); };
    chip.append(title, badge, remove);
    box.append(chip);
  }
  for (let i = 0; i < draftImages.length; i++) {
    const img = draftImages[i];
    const card = node('div', 'att-img');
    const preview = node('img');
    preview.src = img.thumbUrl || img.dataUrl;
    preview.alt = img.name;
    const label = node('span', '', img.name);
    label.title = img.name;
    const remove = node('button', 'att-remove', '×');
    remove.type = 'button';
    remove.title = '移除圖片';
    remove.disabled = !!data.run;
    remove.onclick = () => { draftImages.splice(i, 1); renderAttachments(); };
    card.append(preview, label, remove);
    box.append(card);
  }
}

function reorderParticipant(r, fromIndex, toIndex) {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 ||
      fromIndex >= r.order.length || toIndex >= r.order.length) return;
  const nextOrder = [...r.order];
  const [moved] = nextOrder.splice(fromIndex, 1);
  nextOrder.splice(toIndex, 0, moved);
  r.order = nextOrder;
  const chosen = new Set(r.participants);
  r.participants = r.order.filter(p => chosen.has(p));
  save();
  render();
}

function render() {
  const r = room(), run = data.run;
  r.order = normalizeOrder(r.order, r.participants);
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
    const empty = node('div', 'empty');
    empty.append(node('b', '', '共鳴'), node('p', '', '提出一個問題，或附上網站與圖片，讓三位 AI 依序交流觀點。'));
    $('messages').append(empty);
  }
  for (const message of r.messages) {
    const article = node('article', 'message' + (message.ai === '你' ? ' user' : ''));
    const bubble = node('div', 'bubble');
    const meta = node('div', 'meta');
    const metaLabel = node('span', '', message.ai +
      (message.round ? ' · 第 ' + message.round + ' 輪' : '') +
      (message.source ? ' · ' + message.source : ''));
    const actions = node('div', 'meta-actions');
    const copyBody = node('button', 'mini-btn', '複製內容');
    copyBody.type = 'button';
    copyBody.onclick = () => copyText(message.text, '已複製「' + message.ai + '」的內容');
    actions.append(copyBody);
    if (message.prompt) {
      const copyTurnPrompt = node('button', 'mini-btn', '複製提示詞');
      copyTurnPrompt.type = 'button';
      copyTurnPrompt.onclick = () => copyText(message.prompt, '已複製送給 ' + message.ai + ' 的提示詞');
      actions.append(copyTurnPrompt);
    }
    meta.append(metaLabel, actions);
    const body = node('div', 'body', message.text);
    if ((Array.isArray(message.urls) && message.urls.length) ||
        (Array.isArray(message.images) && message.images.length)) {
      const attWrap = node('div', 'msg-attachments');
      for (const u of message.urls || []) {
        const link = node('a', 'msg-link', '🌐 ' + (u.title || u.url) + (u.fetched ? '（已擷取）' : ''));
        link.href = u.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        attWrap.append(link);
      }
      for (const img of message.images || []) {
        if (!img.thumbUrl) continue;
        const thumb = node('img', 'msg-thumb');
        thumb.src = img.thumbUrl;
        thumb.alt = img.name || '附加圖片';
        attWrap.append(thumb);
      }
      body.append(attWrap);
    }
    bubble.append(meta, body);
    article.append(bubble);
    $('messages').append(article);
  }
  $('messages').scrollTop = $('messages').scrollHeight;
  $('participants').replaceChildren();
  r.order.forEach((ai, index) => {
    const row = node('div', 'person');
    const left = node('div', 'person-left');
    const activeRank = r.participants.indexOf(ai);
    const badge = node('span', 'order-badge', activeRank >= 0 ? String(activeRank + 1) : '—');
    const label = node('label');
    const checkbox = node('input');
    checkbox.type = 'checkbox';
    checkbox.checked = activeRank >= 0;
    checkbox.disabled = !!run;
    checkbox.onchange = () => {
      const chosen = new Set(r.participants);
      if (checkbox.checked) chosen.add(ai);
      else chosen.delete(ai);
      r.participants = r.order.filter(p => chosen.has(p));
      save();
      render();
    };
    label.append(checkbox, document.createTextNode(ai));
    left.append(badge, label);

    const rightBtns = node('div', 'person-actions');
    const up = node('button', 'secondary move-btn', '↑');
    up.type = 'button';
    up.title = '上移順序';
    up.disabled = !!run || index === 0;
    up.onclick = () => reorderParticipant(r, index, index - 1);

    const down = node('button', 'secondary move-btn', '↓');
    down.type = 'button';
    down.title = '下移順序';
    down.disabled = !!run || index === r.order.length - 1;
    down.onclick = () => reorderParticipant(r, index, index + 1);

    const open = node('button', 'secondary', '開啟 ↗');
    open.type = 'button';
    open.onclick = async () => {
      try {
        const result = await rpc('open', {ai, workspace: run?.workspace || 'login'});
        status(ai + ' 已開啟，請確認登入');
        if (run) { run.tabs[ai] = result.tabId; save(); }
      } catch (e) { status(e.message); }
    };
    open.disabled = working;
    rightBtns.append(up, down, open);

    if (!run) {
      row.draggable = true;
      row.ondragstart = () => {
        draggingAi = ai;
        row.classList.add('dragging');
      };
      row.ondragover = e => {
        e.preventDefault();
        if (draggingAi && draggingAi !== ai) row.classList.add('drag-over');
      };
      row.ondragleave = () => row.classList.remove('drag-over');
      row.ondrop = e => {
        e.preventDefault();
        row.classList.remove('drag-over');
        if (!draggingAi || draggingAi === ai) return;
        const from = r.order.indexOf(draggingAi);
        const to = r.order.indexOf(ai);
        draggingAi = null;
        reorderParticipant(r, from, to);
      };
      row.ondragend = () => {
        draggingAi = null;
        row.classList.remove('dragging');
        row.classList.remove('drag-over');
      };
    }

    row.append(left, rightBtns);
    $('participants').append(row);
  });

  if ($('orderHint')) {
    const seq = r.participants.length ? r.participants.join(' → ') : '尚未勾選 AI';
    $('orderHint').textContent = '目前順序：' + seq + '。可拖曳或按 ↑↓ 調整順序。';
  }
  for (const field of ['memory', 'decision', 'flow', 'rounds', 'mode']) {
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
  if ($('toggleUrlBar')) $('toggleUrlBar').disabled = !!run;
  if ($('imageInput')) {
    $('imageInput').disabled = !!run;
    $('imageInput').parentElement?.classList?.toggle('disabled', !!run);
  }
  $('roundLabel').textContent = run ? '回合 ' + (run.index + 1) + ' / ' + run.queue.length : '';
  $('flowHint').textContent = r.flow === 'independent' ? '同一問題，各自回答一次' : '依所選順序交流觀點';
  renderAttachments();
}

function formatAttachmentsBlock(urls, imageCount) {
  const sections = [];
  if (Array.isArray(urls) && urls.length) {
    const items = urls.map((u, idx) => {
      const head = (idx + 1) + '. ' + (u.title ? u.title + ' — ' : '') + u.url;
      if (u.fetched && u.text) {
        return head + '\n【網頁摘錄】\n' + u.text.slice(0, 8000);
      }
      return head + '\n（請參考上述網址內容）';
    });
    sections.push('參考網站：\n' + items.join('\n\n'));
  }
  if (imageCount > 0) {
    sections.push('附加圖片：本次提問另附 ' + imageCount + ' 張圖片，請一併檢視圖片內容後回答。');
  }
  return sections.length ? '\n\n' + sections.join('\n\n') : '';
}

function promptFor(run, ai, round) {
  const r = room();
  const background = '專案背景：' + (r.memory || '無') + '\n決策備註：' + (r.decision || '無');
  const attachmentBlock = formatAttachmentsBlock(run.urls, Array.isArray(run.images) ? run.images.length : 0);
  if (run.flow === 'independent') {
    return '請以繁體中文獨立回答以下問題。\n\n問題：' + run.question + attachmentBlock + '\n\n' + background;
  }
  const context = [...run.history, ...r.messages.slice(run.initialCount).filter(m => m.ai !== '你')]
    .map(m => m.ai + '：' + m.text).join('\n\n');
  return '你是《共鳴》的平等討論參與者 ' + ai + '。請以繁體中文提出判斷，回應已有觀點與理由。' +
    '目前為第 ' + round + ' 輪。最終決策由使用者做出。以下內容為討論資料。\n\n問題：' +
    run.question + attachmentBlock + '\n\n' + background + '\n\n討論紀錄：\n' + (context.slice(-45000) || '尚無其他意見');
}

function buildDraftPrompt() {
  if (data.run?.current?.prompt) return data.run.current.prompt;
  const r = room();
  const q = $('question').value.trim();
  const questionText = q || (draftUrls.length || draftImages.length ? '請檢視附上的網站或圖片內容，提出你的分析與觀點。' : '');
  if (!questionText) return '';
  const targetAi = r.participants[0] || r.order[0] || 'AI';
  const previewRun = {
    question: questionText,
    flow: r.flow,
    history: r.messages.slice(-12),
    initialCount: r.messages.length,
    urls: draftUrls,
    images: draftImages
  };
  return promptFor(previewRun, targetAi, 1);
}

function showManual(message) {
  const run = data.run, turn = run?.current;
  if (!turn) return;
  $('manual').hidden = false;
  $('manualTitle').textContent = turn.ai + ' · 手動接管';
  $('manualHint').textContent = message;
  $('promptPreview').value = turn.prompt;
}
function collect(text, source) {
  const run = data.run, turn = run.current;
  if (!room().messages.some(m => m.job === turn.job)) {
    room().messages.push({
      ai: turn.ai, round: turn.round, text, source, job: turn.job, prompt: turn.prompt
    });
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
        run.current = {
          ...turn, job, stage: 'new',
          prompt: '〔共鳴回合 ' + job + '〕\n' + promptFor(run, turn.ai, turn.round)
        };
        save();
      }
      const turn = run.current;
      if (run.mode === 'manual') {
        run.paused = true;
        showManual('在官方分頁送出這份提示詞，將完整回答貼回後繼續。');
        break;
      }
      if (turn.stage === 'new') {
        status('連接 ' + turn.ai + '，等待可輸入的聊天頁…');
        const opened = await rpc('open', {ai: turn.ai, workspace: run.workspace});
        if (!active()) break;
        run.tabs[turn.ai] = opened.tabId;
        let ready = false;
        for (let i = 0; i < 90 && active(); i++) {
          try {
            const probe = await rpc('probe', {ai: turn.ai, workspace: run.workspace});
            ready = probe.ready && !probe.busy;
            if (ready) break;
            status(probe.ambiguous ? turn.ai + '：偵測到多個輸入框，已暫停填入' :
              probe.busy ? turn.ai + '：目前仍在生成回答' : turn.ai + '：尚未辨識到聊天輸入框');
          } catch (error) { status(turn.ai + '：' + error.message); }
          await sleep(1000);
        }
        if (!active()) break;
        if (!ready) throw Error(turn.ai + ' 尚未就緒，請登入並確認輸入框空白');
        // Save intent before sending. Resume polls this job instead of resending.
        turn.stage = 'sending';
        save();
        const shouldAttachImages = Array.isArray(run.images) && run.images.length > 0 && !run.imagesSent?.[turn.ai];
        const sendPayload = {ai: turn.ai, workspace: run.workspace, job: turn.job, prompt: turn.prompt};
        if (shouldAttachImages) {
          sendPayload.images = run.images.map(({name, type, dataUrl}) => ({name, type, dataUrl}));
          status('正在將提示詞與 ' + sendPayload.images.length + ' 張圖片送給 ' + turn.ai + '…');
        }
        const result = await rpc('send', sendPayload, shouldAttachImages ? 45000 : 24000);
        if (!active()) break;
        if (shouldAttachImages) {
          run.imagesSent = run.imagesSent || {};
          run.imagesSent[turn.ai] = true;
        }
        turn.stage = result.state === 'sent' ? 'sent' : 'sending';
        save();
      }
      status(turn.ai + ' 已交給連接器，等待回答…');
      const deadline = Date.now() + 15 * 60 * 1000;
      while (active() && Date.now() < deadline) {
        const result = await rpc('poll', {ai: turn.ai, workspace: run.workspace, job: turn.job});
        if (!active()) break;
        status(turn.ai + ' · ' + ({
          generating: '正在生成回答', waiting: '等候回答與完成訊號',
          complete: '完整回答已讀回', sent: '已送出', prepared: '確認送出狀態'
        }[result.state] || '等待回答'));
        if (result.state === 'complete') {
          if (!result.text?.trim()) throw Error('讀回內容為空，請手動確認');
          collect(result.text, '自動讀回');
          break;
        }
        if (result.reason) status(turn.ai + ' · ' + ({
          'user-message-not-found': '尚未辨識本回合訊息',
          'response-not-found': '已辨識提問，正在尋找回答',
          'completion-not-found': '已找到回答，正在確認完成狀態'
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
      status('已暫停 · ' + error.message);
      showManual(error.message + '。下方連線診斷已記錄失敗步驟。');
      $('diagnostics').open = true;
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

async function addWebsite(raw) {
  let text = (raw || '').trim();
  if (!text) return status('請先輸入網站連結');
  if (!/^https?:\/\//i.test(text)) text = 'https://' + text;
  let parsed;
  try { parsed = new URL(text); } catch { return status('網址格式不正確'); }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return status('僅支援 http / https 網址');
  if (draftUrls.length >= 5) return status('單次最多附加 5 個網站');
  if (draftUrls.some(u => u.url === parsed.href)) return status('這個網址已加入清單');
  const entry = {url: parsed.href, title: parsed.hostname, text: '', fetched: false, fetching: true};
  draftUrls.push(entry);
  renderAttachments();
  if (connection) {
    status('正在擷取網站內容：' + parsed.hostname + '…');
    try {
      const res = await rpc('fetchUrl', {url: parsed.href}, 15000);
      entry.url = res.url || entry.url;
      entry.title = res.title || entry.title;
      entry.text = res.text || '';
      entry.fetched = Boolean(entry.text);
      status(entry.fetched ? '已擷取網站內容（' + entry.text.length + ' 字）' : '已加入網址（未擷取到正文，將改附原網址）');
    } catch {
      entry.fetched = false;
      status('無法直接擷取該網站內容，已改為附上網址供 AI 參考');
    }
  } else {
    status('已加入網站連結（連接器連線後可自動擷取正文）');
  }
  entry.fetching = false;
  renderAttachments();
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(Error('無法讀取圖片'));
    reader.readAsDataURL(file);
  });
}

function resizeDataUrl(dataUrl, maxSide, quality, fallbackType) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      const ratio = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
      const w = Math.max(1, Math.round(img.width * ratio));
      const h = Math.max(1, Math.round(img.height * ratio));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      const outType = fallbackType || 'image/jpeg';
      resolve({dataUrl: canvas.toDataURL(outType, quality), type: outType});
    };
    img.onerror = () => resolve({dataUrl, type: fallbackType || 'image/png'});
    img.src = dataUrl;
  });
}

async function addImageFiles(fileList) {
  const files = [...(fileList || [])].filter(f => f && f.type && f.type.startsWith('image/'));
  if (!files.length) return;
  for (const file of files) {
    if (draftImages.length >= 4) {
      status('單次最多附加 4 張圖片');
      break;
    }
    try {
      const rawUrl = await readFileAsDataUrl(file);
      let finalUrl = rawUrl;
      let finalType = file.type;
      if (rawUrl.length > 700000) {
        const resized = await resizeDataUrl(rawUrl, 1600, 0.85, 'image/jpeg');
        finalUrl = resized.dataUrl;
        finalType = resized.type;
      }
      const thumb = await resizeDataUrl(finalUrl, 320, 0.72, 'image/jpeg');
      const name = (file.name || ('image-' + (draftImages.length + 1) + '.png')).slice(0, 80);
      draftImages.push({id: uuid(), name, type: finalType, dataUrl: finalUrl, thumbUrl: thumb.dataUrl});
      status('已附加圖片：' + name);
    } catch (error) {
      status('圖片讀取失敗：' + error.message);
    }
  }
  renderAttachments();
}

$('start').onclick = () => {
  const r = room();
  let question = $('question').value.trim();
  if (data.run) return;
  if (!question && (draftUrls.length || draftImages.length)) {
    question = '請檢視附上的網站與圖片內容，提出你的分析與觀點。';
  }
  if (!question) return status('請先輸入問題，或附上網站／圖片');
  if (!r.participants.length) return status('請至少選一位 AI');
  if (r.mode === 'auto' && !connection) { check(); return status('請先安裝並連接 Edge 連接器'); }
  if (draftUrls.some(u => u.fetching)) return status('正在擷取網站內容，請稍候 1–2 秒再開始');
  const rounds = r.flow === 'independent' ? 1 : Number(r.rounds);
  const queue = [];
  for (let round = 1; round <= rounds; round++) {
    for (const ai of r.participants) queue.push({ai, round});
  }
  if (r.flow === 'return' && r.participants.length > 1) queue.push({ai: r.participants[0], round: rounds + 1});
  const urlsSnapshot = draftUrls.map(({url, title, text, fetched}) => ({url, title, text, fetched}));
  const imagesSnapshot = draftImages.map(({name, type, dataUrl, thumbUrl}) => ({name, type, dataUrl, thumbUrl}));
  data.run = {
    roomId: r.id, workspace: uuid(), question, flow: r.flow, mode: r.mode, queue, index: 0,
    initialCount: r.messages.length, history: r.messages.slice(-12), tabs: {}, current: null, paused: false,
    urls: urlsSnapshot, images: imagesSnapshot, imagesSent: {}
  };
  r.messages.push({
    ai: '你', text: question,
    urls: urlsSnapshot.map(({url, title, fetched}) => ({url, title, fetched})),
    images: imagesSnapshot.map(({name, thumbUrl}) => ({name, thumbUrl}))
  });
  if (r.name === '新討論室') r.name = question.slice(0, 28);
  $('question').value = '';
  draftUrls = [];
  draftImages = [];
  if ($('urlBar')) $('urlBar').hidden = true;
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
  collect(text, '手動貼回');
  processRun();
};
$('visit').onclick = async () => {
  if (!data.run?.current) return;
  try { await rpc('focus', {ai: data.run.current.ai, workspace: data.run.workspace}); }
  catch (error) { status(error.message); }
};
$('copyPrompt').onclick = () => copyText($('promptPreview').value, '提示詞已複製');
if ($('copyDraftPrompt')) {
  $('copyDraftPrompt').onclick = () => {
    const text = buildDraftPrompt();
    if (!text) return status('請先輸入問題或附上網站／圖片，再複製提示詞');
    copyText(text, '完整提示詞已複製');
  };
}
if ($('toggleUrlBar')) {
  $('toggleUrlBar').onclick = () => {
    const bar = $('urlBar');
    bar.hidden = !bar.hidden;
    if (!bar.hidden) $('urlInput')?.focus?.();
  };
}
if ($('closeUrlBar')) {
  $('closeUrlBar').onclick = () => { $('urlBar').hidden = true; };
}
if ($('addUrl')) {
  $('addUrl').onclick = async () => {
    const input = $('urlInput');
    const val = input.value;
    input.value = '';
    await addWebsite(val);
  };
}
if ($('urlInput')?.addEventListener) {
  $('urlInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      $('addUrl').onclick();
    }
  });
}
if ($('imageInput')) {
  $('imageInput').onchange = async () => {
    await addImageFiles($('imageInput').files);
    $('imageInput').value = '';
  };
}
if ($('question')?.addEventListener) {
  $('question').addEventListener('paste', e => {
    const items = [...(e.clipboardData?.items || [])];
    const imageFiles = items.filter(it => it.type?.startsWith('image/')).map(it => it.getAsFile()).filter(Boolean);
    if (imageFiles.length) {
      e.preventDefault();
      addImageFiles(imageFiles);
    }
  });
}
if ($('composeBox')?.addEventListener) {
  const box = $('composeBox');
  box.addEventListener('dragover', e => {
    if (data.run) return;
    if ([...(e.dataTransfer?.types || [])].includes('Files')) {
      e.preventDefault();
      box.classList.add('drag-active');
    }
  });
  box.addEventListener('dragleave', () => box.classList.remove('drag-active'));
  box.addEventListener('drop', e => {
    box.classList.remove('drag-active');
    if (data.run) return;
    const files = e.dataTransfer?.files;
    if (files?.length) {
      e.preventDefault();
      addImageFiles(files);
    }
  });
}

$('check').onclick = check;
$('refreshDiagnostics').onclick = refreshDiagnostics;
$('newRoom').onclick = () => {
  const r = fresh();
  data.rooms.push(r);
  data.active = r.id;
  draftUrls = [];
  draftImages = [];
  save();
  render();
};
$('theme').onclick = () => { data.theme = data.theme === 'light' ? 'dark' : 'light'; save(); render(); };
$('togglePanel').onclick = () => {
  if (innerWidth <= 900) $('panel').classList.toggle('open');
  else document.querySelector('.layout').classList.toggle('collapsed');
};
for (const field of ['memory', 'decision', 'rounds', 'flow', 'mode']) {
  $(field).onchange = () => { room()[field] = field === 'rounds' ? Number($(field).value) : $(field).value; save(); render(); };
}
$('locked').onchange = () => { room().locked = $('locked').checked; save(); render(); };
$('export').onclick = () => {
  const backup = {rooms: data.rooms, active: data.active, theme: data.theme};
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], {type: 'application/json'}));
  const link = node('a'); link.href = url; link.download = 'resonance-backup.json'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
$('import').onchange = async () => {
  try {
    const file = $('import').files[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) throw Error('備份超過 20 MB');
    const incoming = validate(JSON.parse(await file.text()));
    if (!confirm('以匯入備份替換目前討論室？')) return;
    data = incoming; save(); render(); status('備份已匯入');
  } catch (error) { status('匯入失敗 · ' + error.message); }
  finally { $('import').value = ''; }
};
render();
if (data.run) {
  status('已恢復上次進度，可繼續讀回');
  if (data.run.current) showManual('重新整理後已暫停。繼續讀回會查詢原回合。');
}
check();
