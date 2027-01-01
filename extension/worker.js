import {runPageAction} from './page-driver.js';

const SITE = 'https://fyleo989-pixel.github.io/resonance-studio/';
const urls = {
  ChatGPT:'https://chatgpt.com/',
  Claude:'https://claude.ai/new',
  Gemini:'https://gemini.google.com/app',
  'AI Studio':'https://aistudio.google.com/prompts/new_chat',
  Grok:'https://grok.com/',
  DeepSeek:'https://chat.deepseek.com/',
  Perplexity:'https://www.perplexity.ai/',
  Copilot:'https://copilot.microsoft.com/',
  Qwen:'https://chat.qwen.ai/',
  Kimi:'https://www.kimi.com/',
  Mistral:'https://chat.mistral.ai/'
};
const openaiCompatEndpoints = {
  ChatGPT:'https://api.openai.com/v1/chat/completions',
  Grok:'https://api.x.ai/v1/chat/completions',
  DeepSeek:'https://api.deepseek.com/v1/chat/completions',
  Perplexity:'https://api.perplexity.ai/chat/completions',
  Qwen:'https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions',
  Kimi:'https://api.moonshot.ai/v1/chat/completions',
  Mistral:'https://api.mistral.ai/v1/chat/completions'
};
function normalizeCustomUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  let text = rawUrl.trim();
  if (!text) return '';
  if (!/^https?:\/\//i.test(text)) text = 'https://' + text;
  try {
    const parsed = new URL(text);
    const isLocal = parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
    if (parsed.protocol !== 'https:' && !isLocal) return '';
    return parsed.href;
  } catch {
    return '';
  }
}
function resolveAiTarget(ai, customUrl) {
  if (Object.hasOwn(urls, ai)) {
    return {url: urls[ai], origin: new URL(urls[ai]).origin, isCustom: false};
  }
  if (typeof ai === 'string' && ai.trim().length >= 1 && ai.trim().length <= 40) {
    const clean = normalizeCustomUrl(customUrl);
    if (clean) {
      return {url: clean, origin: new URL(clean).origin, isCustom: true};
    }
  }
  return null;
}
const locks = new Map();
chrome.action.onClicked.addListener(() => chrome.tabs.create({url:SITE}));
function dashboard(sender) {
  if (sender.frameId !== 0 || !sender.tab) throw Error('僅接受共鳴主頁的請求');
  const url = new URL(sender.url);
  const isOfficial = url.origin === new URL(SITE).origin && url.pathname.startsWith(new URL(SITE).pathname);
  const isLocal = url.protocol === 'http:' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1');
  if (!isOfficial && !isLocal) {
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
function isPrivateHost(hostname) {
  const host = (hostname || '').toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.local')) return true;
  if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(host)) return true;
  if (host === '::1' || host.startsWith('[::1]')) return true;
  return false;
}
function decodeHtmlEntities(text) {
  return (text || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => {
      const code = Number(n);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    });
}
function htmlToReadableText(html) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = decodeHtmlEntities((titleMatch?.[1] || '').replace(/\s+/g, ' ').trim()).slice(0, 120);
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  const raw = bodyMatch ? bodyMatch[1] : html;
  const cleaned = raw
    .replace(/<(script|style|noscript|svg|iframe|template)[^>]*>[\s\S]*?<\/\1>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|tr|section|article|blockquote|br|hr)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  const text = decodeHtmlEntities(cleaned)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim()
    .slice(0, 12000);
  return {title, text};
}
async function fetchWebpage(rawUrl) {
  let parsed;
  try { parsed = new URL(rawUrl); } catch { throw Error('網址格式不正確'); }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw Error('僅支援 http / https 網址');
  if (isPrivateHost(parsed.hostname)) throw Error('不允許擷取本機或內網網址');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(parsed.href, {
      method: 'GET',
      credentials: 'omit',
      redirect: 'follow',
      signal: controller.signal
    });
    if (!res.ok) throw Error('網站回應狀態碼 ' + res.status);
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const raw = (await res.text()).slice(0, 600000);
    if (contentType.includes('text/html') || /<html|<body/i.test(raw.slice(0, 2000))) {
      const {title, text} = htmlToReadableText(raw);
      return {url: res.url || parsed.href, title: title || parsed.hostname, text, fetched: true};
    }
    const mdHeading = raw.match(/^\s*#\s+([^\r\n]{1,80})/m);
    const derivedTitle = mdHeading ? mdHeading[1].trim() : (parsed.pathname && parsed.pathname !== '/' ? parsed.hostname + parsed.pathname : parsed.hostname);
    return {
      url: res.url || parsed.href,
      title: derivedTitle.slice(0, 100),
      text: raw.trim().slice(0, 24000),
      fetched: true
    };
  } finally {
    clearTimeout(timer);
  }
}

function normalizeMcpEndpoint(rawUrl) {
  let text = (rawUrl || '').trim();
  if (!text) throw Error('請填入 MCP 伺服器網址');
  if (!/^https?:\/\//i.test(text)) text = 'https://' + text;
  let parsed;
  try { parsed = new URL(text); } catch { throw Error('MCP 網址格式不正確'); }
  const host = (parsed.hostname || '').toLowerCase();
  const isLoopback = host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]';
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLoopback)) {
    throw Error('MCP 端點僅支援 https://，或本機 http://localhost / http://127.0.0.1');
  }
  if (!isLoopback && isPrivateHost(host)) {
    throw Error('不允許連線至內網私有位址的 MCP 伺服器');
  }
  return parsed.href;
}

function parseMcpRpcResponse(rawText, contentType, expectedId) {
  const ct = (contentType || '').toLowerCase();
  if (ct.includes('text/event-stream') || /^event:|^data:/m.test(rawText.trimStart())) {
    const messages = [];
    const lines = rawText.replace(/\r\n?/g, '\n').split('\n');
    let dataBuf = [];
    const flush = () => {
      if (!dataBuf.length) return;
      const joined = dataBuf.join('\n').trim();
      dataBuf = [];
      if (!joined || joined === '[DONE]') return;
      try { messages.push(JSON.parse(joined)); } catch {}
    };
    for (const line of lines) {
      if (!line.trim()) { flush(); continue; }
      if (line.startsWith('data:')) dataBuf.push(line.slice(5).trimStart());
    }
    flush();
    const matched = messages.find(m => m && m.id === expectedId) || messages.find(m => m && (m.result !== undefined || m.error !== undefined));
    if (matched) return matched;
    throw Error('無法解析 MCP SSE 回應內容');
  }
  if (!rawText.trim()) return {};
  let parsed;
  try { parsed = JSON.parse(rawText); } catch {
    throw Error('MCP 伺服器回傳非 JSON 格式：' + rawText.slice(0, 120));
  }
  if (Array.isArray(parsed)) {
    return parsed.find(m => m && m.id === expectedId) || parsed[0] || {};
  }
  return parsed;
}

async function mcpRpcCall(endpoint, token, sessionId, method, params, reqId, isNotification = false) {
  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json, text/event-stream'
  };
  const cleanToken = (token || '').trim();
  if (cleanToken) {
    headers['Authorization'] = /^Bearer\s+/i.test(cleanToken) ? cleanToken : ('Bearer ' + cleanToken);
  }
  if (sessionId) headers['Mcp-Session-Id'] = sessionId;

  const body = isNotification
    ? {jsonrpc: '2.0', method, ...(params !== undefined ? {params} : {})}
    : {jsonrpc: '2.0', id: reqId, method, ...(params !== undefined ? {params} : {})};

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      credentials: 'omit',
      signal: controller.signal
    });
    const nextSessionId = res.headers.get('mcp-session-id') || res.headers.get('Mcp-Session-Id') || sessionId || '';
    const raw = (await res.text()).slice(0, 800000);
    if (!res.ok) {
      let detail = raw.slice(0, 180).trim();
      try {
        const errJson = JSON.parse(raw);
        if (errJson?.error?.message) detail = errJson.error.message;
      } catch {}
      throw Error('MCP 請求失敗（HTTP ' + res.status + '）' + (detail ? '：' + detail : ''));
    }
    if (isNotification || res.status === 202 || !raw.trim()) {
      return {result: null, sessionId: nextSessionId};
    }
    const rpcMsg = parseMcpRpcResponse(raw, res.headers.get('content-type') || '', reqId);
    if (rpcMsg?.error) {
      const code = rpcMsg.error.code;
      const err = Error('MCP 錯誤（' + (code ?? 'unknown') + '）：' + (rpcMsg.error.message || '呼叫失敗'));
      err.mcpCode = code;
      throw err;
    }
    return {result: rpcMsg?.result ?? null, sessionId: nextSessionId};
  } finally {
    clearTimeout(timer);
  }
}

async function mcpHandshake(endpoint, token) {
  const init = await mcpRpcCall(endpoint, token, '', 'initialize', {
    protocolVersion: '2025-03-26',
    capabilities: {},
    clientInfo: {name: 'resonance-studio', version: chrome.runtime.getManifest().version}
  }, 1);
  const sessionId = init.sessionId || '';
  // 送出 notifications/initialized（部分無狀態伺服器不需回應，失敗則略過）
  try {
    await mcpRpcCall(endpoint, token, sessionId, 'notifications/initialized', {}, null, true);
  } catch {}
  return {
    sessionId,
    serverInfo: init.result?.serverInfo || null,
    protocolVersion: init.result?.protocolVersion || '2025-03-26',
    capabilities: init.result?.capabilities || {}
  };
}

function formatMcpContentBlocks(blocks) {
  if (!Array.isArray(blocks)) return '';
  const parts = [];
  for (const item of blocks) {
    if (!item || typeof item !== 'object') continue;
    if (typeof item.text === 'string' && item.text.trim()) {
      parts.push(item.text.trim());
    } else if (item.resource && typeof item.resource === 'object') {
      const head = item.resource.uri ? '【資源：' + item.resource.uri + '】\n' : '';
      if (typeof item.resource.text === 'string' && item.resource.text.trim()) {
        parts.push(head + item.resource.text.trim());
      }
    } else if (item.type === 'image') {
      parts.push('（回傳了一張圖片內容）');
    } else {
      try { parts.push(JSON.stringify(item, null, 2)); } catch {}
    }
  }
  return parts.join('\n\n').trim().slice(0, 24000);
}

async function handleMcp(m) {
  const endpoint = normalizeMcpEndpoint(m.url);
  const token = typeof m.token === 'string' ? m.token : '';
  const op = m.op || 'discover';
  const session = await mcpHandshake(endpoint, token);

  if (op === 'discover') {
    let resources = [];
    let tools = [];
    try {
      const resList = await mcpRpcCall(endpoint, token, session.sessionId, 'resources/list', {}, 2);
      if (Array.isArray(resList.result?.resources)) {
        resources = resList.result.resources.slice(0, 80).map(r => ({
          uri: String(r.uri || ''),
          name: String(r.name || r.uri || '').slice(0, 120),
          description: String(r.description || '').slice(0, 240),
          mimeType: String(r.mimeType || '')
        })).filter(r => r.uri);
      }
    } catch (err) {
      if (err?.mcpCode !== -32601 && !/method not found|not supported|not implemented/i.test(err?.message || '')) {
        // 某些 MCP 僅提供 tools 不支援 resources，不阻斷探索
      }
    }
    try {
      const toolList = await mcpRpcCall(endpoint, token, session.sessionId, 'tools/list', {}, 3);
      if (Array.isArray(toolList.result?.tools)) {
        tools = toolList.result.tools.slice(0, 60).map(t => ({
          name: String(t.name || '').slice(0, 100),
          description: String(t.description || '').slice(0, 240),
          inputSchema: t.inputSchema && typeof t.inputSchema === 'object' ? t.inputSchema : null
        })).filter(t => t.name);
      }
    } catch (err) {
      if (err?.mcpCode !== -32601 && !/method not found|not supported|not implemented/i.test(err?.message || '')) {
        // 同上，若只提供 resources 不阻斷探索
      }
    }
    return {
      ok: true,
      serverInfo: session.serverInfo,
      protocolVersion: session.protocolVersion,
      resources,
      tools
    };
  }

  if (op === 'readResource') {
    const uri = typeof m.uri === 'string' ? m.uri.trim() : '';
    if (!uri) throw Error('缺少資源 URI');
    const res = await mcpRpcCall(endpoint, token, session.sessionId, 'resources/read', {uri}, 4);
    const contents = Array.isArray(res.result?.contents) ? res.result.contents : [];
    const text = contents
      .map(c => {
        if (typeof c?.text === 'string' && c.text.trim()) return c.text.trim();
        if (typeof c?.blob === 'string') return '（二進位資源：' + (c.mimeType || 'binary') + '）';
        return '';
      })
      .filter(Boolean)
      .join('\n\n')
      .trim()
      .slice(0, 24000);
    if (!text) throw Error('此 MCP 資源沒有回傳可讀文字內容');
    return {ok: true, uri, text};
  }

  if (op === 'callTool') {
    const name = typeof m.name === 'string' ? m.name.trim() : '';
    if (!name) throw Error('缺少工具名稱');
    const args = m.arguments && typeof m.arguments === 'object' && !Array.isArray(m.arguments) ? m.arguments : {};
    const res = await mcpRpcCall(endpoint, token, session.sessionId, 'tools/call', {name, arguments: args}, 5);
    const text = formatMcpContentBlocks(res.result?.content) ||
      (res.result && typeof res.result === 'object' ? JSON.stringify(res.result, null, 2).slice(0, 24000) : '');
    if (!text) throw Error('MCP 工具回傳內容為空');
    return {ok: true, name, isError: Boolean(res.result?.isError), text};
  }

  throw Error('未知的 MCP 操作');
}
function sanitizeImages(images) {
  if (!Array.isArray(images) || !images.length) return [];
  if (images.length > 4) throw Error('單次最多附加 4 張圖片');
  return images.map((img, index) => {
    if (!img || typeof img.dataUrl !== 'string' || !/^data:image\/[a-z0-9.+-]+;base64,/i.test(img.dataUrl)) {
      throw Error('圖片格式不符');
    }
    if (img.dataUrl.length > 4 * 1024 * 1024) {
      throw Error('單張圖片過大，請縮小後再試');
    }
    return {
      name: typeof img.name === 'string' && img.name.trim() ? img.name.trim().slice(0, 100) : 'image-' + (index + 1) + '.png',
      type: typeof img.type === 'string' && img.type.startsWith('image/') ? img.type : 'image/png',
      dataUrl: img.dataUrl
    };
  });
}
function sanitizeFiles(files) {
  if (!Array.isArray(files) || !files.length) return [];
  if (files.length > 4) throw Error('單次最多附加 4 個檔案');
  return files.map((file, index) => {
    if (!file || typeof file.dataUrl !== 'string' || !/^data:[^;]*;base64,/i.test(file.dataUrl)) {
      throw Error('檔案編碼格式不符');
    }
    if (file.dataUrl.length > 15 * 1024 * 1024) {
      throw Error('單個檔案過大（上限約 10 MB），請縮小後再試');
    }
    return {
      name: typeof file.name === 'string' && file.name.trim() ? file.name.trim().slice(0, 120) : 'file-' + (index + 1),
      type: typeof file.type === 'string' && file.type.trim() ? file.type.trim().slice(0, 100) : 'application/octet-stream',
      lastModified: Number(file.lastModified) > 0 ? Number(file.lastModified) : Date.now(),
      dataUrl: file.dataUrl
    };
  });
}
function isNonChatPath(ai, pathname) {
  const p = (pathname || '/').toLowerCase();
  if (ai === 'Claude') {
    return /^\/(?:artifact|artifacts|public|share|settings|login|auth|pricing|download|docs|recents|upgrade|logout|oauth)(?:\/|$)/i.test(p);
  }
  if (ai === 'ChatGPT') {
    return /^\/(?:share|auth|pricing|admin|settings|codex|sora|library|apps)(?:\/|$)/i.test(p);
  }
  if (ai === 'Gemini') {
    return /^(?:\/u\/\d+)?\/(?:share|faq|updates|extensions|settings|saved-info|gems\/view)(?:\/|$)/i.test(p);
  }
  if (ai === 'AI Studio') {
    return /^\/(?:apikey|api-keys|usage|billing|plan_information|library|live|apps|settings|login|auth)(?:\/|$)/i.test(p);
  }
  return /^\/(?:share|login|signin|signup|auth|oauth|pricing|settings|account|privacy|terms|download|docs|logout)(?:\/|$)/i.test(p);
}
function safeResumeUrl(ai, resumeUrl, expectedOrigin) {
  if (!resumeUrl || typeof resumeUrl !== 'string') return null;
  try {
    const origin = expectedOrigin || (Object.hasOwn(urls, ai) ? new URL(urls[ai]).origin : '');
    if (!origin) return null;
    const parsed = new URL(resumeUrl);
    if (parsed.origin === origin && parsed.pathname && parsed.pathname !== '/' && !isNonChatPath(ai, parsed.pathname)) {
      return parsed.href;
    }
  } catch {}
  return null;
}
async function listAiTabs(senderWindowId, customAis = []) {
  const all = await chrome.tabs.query({});
  const targetMap = {...urls};
  if (Array.isArray(customAis)) {
    for (const item of customAis) {
      if (!item || typeof item.name !== 'string') continue;
      const name = item.name.trim().slice(0, 40);
      const cleanUrl = normalizeCustomUrl(item.url);
      if (name && cleanUrl && !Object.hasOwn(targetMap, name)) {
        targetMap[name] = cleanUrl;
      }
    }
  }
  const grouped = {};
  for (const ai of Object.keys(targetMap)) grouped[ai] = [];
  for (const tab of all) {
    const addr = tab.url || tab.pendingUrl || '';
    if (!addr) continue;
    let parsed;
    try { parsed = new URL(addr); } catch { continue; }
    for (const [ai, base] of Object.entries(targetMap)) {
      let baseOrigin;
      try { baseOrigin = new URL(base).origin; } catch { continue; }
      if (parsed.origin === baseOrigin) {
        if (isNonChatPath(ai, parsed.pathname)) break;
        grouped[ai].push({
          id: tab.id,
          windowId: tab.windowId,
          sameWindow: tab.windowId === senderWindowId,
          active: Boolean(tab.active),
          title: (tab.title || ai).slice(0, 80),
          url: parsed.href,
          path: parsed.pathname || '/'
        });
        break;
      }
    }
  }
  for (const ai of Object.keys(grouped)) {
    grouped[ai].sort((a, b) => Number(b.sameWindow) - Number(a.sameWindow) || a.id - b.id);
  }
  return {tabs: grouped};
}
function sameConversationUrl(tabUrl, targetUrl) {
  if (!tabUrl || !targetUrl) return false;
  try {
    const a = new URL(tabUrl);
    const b = new URL(targetUrl);
    return a.origin === b.origin && a.pathname.replace(/\/$/, '') === b.pathname.replace(/\/$/, '');
  } catch { return false; }
}
async function aiTab(key, ai, open, options = {}) {
  const {resumeUrl, resetTab, pinnedTabId, senderWindowId, targetUrl: customTargetUrl} = options;
  const resolved = resolveAiTarget(ai, customTargetUrl);
  if (!resolved) throw Error('不支援的 AI 平台');
  const baseUrl = resolved.url;
  const expectedOrigin = resolved.origin;
  let skippedNonChatPath = '';

  // 1. 優先使用使用者在設定裡指定的固定分頁（略過 /artifact 等非聊天頁面）
  if (!resetTab && Number.isInteger(pinnedTabId) && pinnedTabId > 0) {
    try {
      const pinned = await chrome.tabs.get(pinnedTabId);
      const addr = pinned.url || pinned.pendingUrl;
      if (!addr) {
        await put(key, pinned.id);
        return {tab: pinned, reused: true};
      }
      const parsed = new URL(addr);
      if (parsed.origin === expectedOrigin) {
        if (!isNonChatPath(ai, parsed.pathname)) {
          await put(key, pinned.id);
          return {tab: pinned, reused: true};
        }
        skippedNonChatPath = parsed.pathname;
      }
    } catch {}
  }

  // 2. 次優先：沿用 session 中已綁定的原分頁（若已離開或切到非聊天頁則略過／報錯）
  const saved = resetTab ? null : await get(key);
  if (saved) {
    let tab;
    try {
      tab = await chrome.tabs.get(saved);
    } catch (error) {
      if (!open) {
        throw Error('原 AI 分頁已關閉（'+error.message+'），請結束本次後開始新討論');
      }
      tab = null;
    }
    if (tab) {
      const address = tab.url || tab.pendingUrl;
      if (address) {
        const parsed = new URL(address);
        if (parsed.origin !== expectedOrigin) {
          if (!open) {
            throw Error('AI 分頁目前位於 '+parsed.origin+'，請回到 '+baseUrl);
          }
          tab = null;
        } else if (isNonChatPath(ai, parsed.pathname)) {
          if (!open) {
            throw Error(ai + ' 分頁目前停留在非聊天頁面（' + parsed.pathname + '），請切回原本的聊天分頁');
          }
          skippedNonChatPath = skippedNonChatPath || parsed.pathname;
          tab = null;
        } else {
          return {tab, reused: true};
        }
      } else {
        return {tab, reused: true};
      }
    }
  }
  if (!open) throw Error('找不到原 AI 分頁，請手動接管');

  // 3. 若 session 遺失（例如重整共鳴頁），先在目前瀏覽器分頁尋找是否已經開著同一個對話分頁，避免重複開新分頁
  const validResume = !resetTab ? safeResumeUrl(ai, resumeUrl, expectedOrigin) : null;
  if (!resetTab) {
    try {
      const all = await chrome.tabs.query({});
      const sameOriginTabs = all.filter(t => {
        const addr = t.url || t.pendingUrl;
        if (!addr) return false;
        try {
          const parsed = new URL(addr);
          return parsed.origin === expectedOrigin && !isNonChatPath(ai, parsed.pathname);
        } catch { return false; }
      });
      // 先找網址完全吻合原對話的分頁（同視窗優先）
      let matched = null;
      if (validResume) {
        const exact = sameOriginTabs.filter(t => sameConversationUrl(t.url || t.pendingUrl, validResume));
        matched = exact.find(t => t.windowId === senderWindowId) || exact[0];
      }
      if (matched) {
        await put(key, matched.id);
        return {tab: matched, reused: true, skippedNonChatPath};
      }
    } catch {}
  }

  // 4. 確實沒有對應分頁時，才開啟一個新分頁（帶入同視窗 windowId 避免跨視窗 openerTabId 報錯）
  const targetUrl = validResume || baseUrl;
  const createOpts = {url: targetUrl, active: true};
  if (Number.isInteger(senderWindowId) && senderWindowId > 0) {
    createOpts.windowId = senderWindowId;
    const openerId = Number(key.split(':')[1]);
    if (Number.isInteger(openerId) && openerId > 0) createOpts.openerTabId = openerId;
  }
  let tab;
  try {
    tab = await chrome.tabs.create(createOpts);
  } catch {
    const fallbackOpts = {url: targetUrl, active: true};
    if (Number.isInteger(senderWindowId) && senderWindowId > 0) fallbackOpts.windowId = senderWindowId;
    try { tab = await chrome.tabs.create(fallbackOpts); }
    catch { tab = await chrome.tabs.create({url: targetUrl, active: true}); }
  }
  await put(key,tab.id);
  return {tab, reused: targetUrl !== baseUrl, skippedNonChatPath};
}
async function message(tabId, payload, expectedOrigin) {
  try {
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
const isProvisionalPath = p => !p || /\/c\/local[-:%]/i.test(p) || /\/project\/?$/i.test(p) || /^\/new\/?$/i.test(p);

function parseDataUrl(dataUrl, fallbackMime = 'image/png') {
  const comma = (dataUrl || '').indexOf(',');
  if (comma < 0) throw Error('圖片編碼格式錯誤');
  const meta = dataUrl.slice(0, comma);
  const match = meta.match(/data:([^;]+);base64/i);
  return {
    mimeType: match ? match[1] : fallbackMime,
    base64: dataUrl.slice(comma + 1)
  };
}
async function callOfficialApi(m) {
  const ai = m.ai;
  const apiKey = (m.apiKey || '').trim();
  const model = (m.model || '').trim();
  const customEndpoint = normalizeCustomUrl(m.apiBaseUrl);
  const compatEndpoint = openaiCompatEndpoints[ai] || customEndpoint;
  const isGeminiLike = ai === 'Gemini' || ai === 'AI Studio';
  if (ai !== 'Claude' && !isGeminiLike && !compatEndpoint) {
    throw Error(ai + ' 尚未設定 API 端點，請改用自動網頁或安全手動模式');
  }
  if (!apiKey) throw Error('請先設定 ' + ai + ' 的官方 API Key');
  if (!model) throw Error('請先設定 ' + ai + ' 的模型名稱');
  const images = sanitizeImages(m.images);
  const files = sanitizeFiles(m.files);
  const pdfFiles = files.filter(f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
  const promptText = typeof m.prompt === 'string' ? m.prompt : '';
  const systemPrompt = typeof m.systemPrompt === 'string' ? m.systemPrompt : '';
  const history = Array.isArray(m.apiMessages) ? m.apiMessages : [];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120000);

  try {
    if (ai !== 'Claude' && !isGeminiLike && compatEndpoint) {
      const messages = [];
      if (systemPrompt) messages.push({role: 'system', content: systemPrompt});
      for (const h of history) {
        if (!h || typeof h.content !== 'string') continue;
        messages.push({role: h.role === 'assistant' ? 'assistant' : 'user', content: h.content});
      }
      if (images.length || (ai === 'ChatGPT' && pdfFiles.length)) {
        const content = [{type: 'text', text: promptText}];
        if (ai === 'ChatGPT') {
          for (const f of pdfFiles) {
            content.push({type: 'file', file: {filename: f.name, file_data: f.dataUrl}});
          }
        }
        for (const img of images) {
          content.push({type: 'image_url', image_url: {url: img.dataUrl}});
        }
        messages.push({role: 'user', content});
      } else {
        messages.push({role: 'user', content: promptText});
      }
      const res = await fetch(compatEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + apiKey
        },
        body: JSON.stringify({model, messages}),
        signal: controller.signal
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw Error(ai + ' API 錯誤（' + res.status + '）：' + (json?.error?.message || res.statusText));
      const text = (json?.choices?.[0]?.message?.content || '').trim();
      if (!text) throw Error(ai + ' API 回傳內容為空');
      return {state: 'complete', text, model};
    }

    if (ai === 'Claude') {
      const messages = [];
      for (const h of history) {
        if (!h || typeof h.content !== 'string') continue;
        messages.push({role: h.role === 'assistant' ? 'assistant' : 'user', content: h.content});
      }
      if (images.length || pdfFiles.length) {
        const content = [];
        for (const f of pdfFiles) {
          const {base64} = parseDataUrl(f.dataUrl, 'application/pdf');
          content.push({type: 'document', source: {type: 'base64', media_type: 'application/pdf', data: base64}});
        }
        for (const img of images) {
          const {mimeType, base64} = parseDataUrl(img.dataUrl, img.type);
          content.push({type: 'image', source: {type: 'base64', media_type: mimeType, data: base64}});
        }
        content.push({type: 'text', text: promptText});
        messages.push({role: 'user', content});
      } else {
        messages.push({role: 'user', content: promptText});
      }
      const payload = {model, max_tokens: 4096, messages};
      if (systemPrompt) payload.system = systemPrompt;
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw Error('Claude API 錯誤（' + res.status + '）：' + (json?.error?.message || res.statusText));
      const text = (json?.content || []).filter(b => b?.type === 'text').map(b => b.text).join('\n').trim();
      if (!text) throw Error('Claude API 回傳內容為空');
      return {state: 'complete', text, model};
    }

    if (isGeminiLike) {
      const contents = [];
      for (const h of history) {
        if (!h || typeof h.content !== 'string') continue;
        contents.push({
          role: h.role === 'assistant' ? 'model' : 'user',
          parts: [{text: h.content}]
        });
      }
      const userParts = [];
      for (const f of pdfFiles) {
        const {base64} = parseDataUrl(f.dataUrl, 'application/pdf');
        userParts.push({inline_data: {mime_type: 'application/pdf', data: base64}});
      }
      for (const img of images) {
        const {mimeType, base64} = parseDataUrl(img.dataUrl, img.type);
        userParts.push({inline_data: {mime_type: mimeType, data: base64}});
      }
      userParts.push({text: promptText});
      contents.push({role: 'user', parts: userParts});
      const payload = {contents};
      if (systemPrompt) payload.system_instruction = {parts: [{text: systemPrompt}]};
      const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw Error('Gemini API 錯誤（' + res.status + '）：' + (json?.error?.message || res.statusText));
      const parts = json?.candidates?.[0]?.content?.parts || [];
      const textParts = parts.map(p => p?.text || '').filter(Boolean);
      const apiImages = [];
      for (const p of parts) {
        const inline = p?.inlineData || p?.inline_data;
        const mime = inline?.mimeType || inline?.mime_type || '';
        const b64 = inline?.data || '';
        if (b64 && /^image\//i.test(mime)) {
          const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'jpg';
          apiImages.push({
            name: 'gemini-image-' + (apiImages.length + 1) + '.' + ext,
            type: mime,
            dataUrl: 'data:' + mime + ';base64,' + b64
          });
        }
      }
      const text = textParts.join('\n').trim() || (apiImages.length ? '（已生成 ' + apiImages.length + ' 張圖片）' : '');
      if (!text && !apiImages.length) throw Error('Gemini API 回傳內容為空');
      return apiImages.length ? {state: 'complete', text, images: apiImages.slice(0, 4), model} : {state: 'complete', text, model};
    }

    throw Error('未知 AI 平台');
  } catch (error) {
    if (error?.name === 'AbortError') throw Error(ai + ' 官方 API 回應逾時（超過 120 秒）');
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function arrayBufferToBase64(buf) {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(bin);
}

async function resizeBlobInWorker(blob, maxSide, quality) {
  if (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') return null;
  try {
    const bmp = await createImageBitmap(blob);
    try {
      const ratio = Math.min(1, maxSide / Math.max(bmp.width || 1, bmp.height || 1));
      const w = Math.max(1, Math.round(bmp.width * ratio));
      const h = Math.max(1, Math.round(bmp.height * ratio));
      const canvas = new OffscreenCanvas(w, h);
      canvas.getContext('2d').drawImage(bmp, 0, 0, w, h);
      let out = await canvas.convertToBlob({type: 'image/webp', quality}).catch(() => null);
      if (!out) out = await canvas.convertToBlob({type: 'image/jpeg', quality}).catch(() => null);
      if (!out) return null;
      const b64 = await arrayBufferToBase64(await out.arrayBuffer());
      return {type: out.type || 'image/webp', dataUrl: 'data:' + (out.type || 'image/webp') + ';base64,' + b64};
    } finally {
      bmp.close?.();
    }
  } catch {
    return null;
  }
}

async function fetchImageAsDataUrl(url, fallbackName = 'ai-image.webp') {
  if (!/^https?:\/\//i.test(url || '')) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    let res = await fetch(url, {credentials: 'include', signal: controller.signal}).catch(() => null);
    if (!res || !res.ok) {
      res = await fetch(url, {signal: controller.signal}).catch(() => null);
    }
    if (!res || !res.ok) return null;
    const blob = await res.blob();
    if (!blob || blob.size === 0 || blob.size > 20 * 1024 * 1024) return null;
    const sized = await resizeBlobInWorker(blob, 1440, 0.88);
    const thumb = await resizeBlobInWorker(blob, 420, 0.78);
    if (sized) {
      return {
        name: fallbackName,
        type: sized.type,
        dataUrl: sized.dataUrl,
        thumbUrl: thumb?.dataUrl || sized.dataUrl,
        sourceUrl: url
      };
    }
    const mime = blob.type && blob.type.startsWith('image/') ? blob.type : 'image/png';
    const b64 = await arrayBufferToBase64(await blob.arrayBuffer());
    const dataUrl = 'data:' + mime + ';base64,' + b64;
    if (dataUrl.length > 4 * 1024 * 1024) return null;
    return {name: fallbackName, type: mime, dataUrl, thumbUrl: dataUrl, sourceUrl: url};
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function resolveCapturedImages(tabId, jobId, bound, expectedOrigin, allowGeneric = false) {
  let rawList = [];
  try {
    const cap = await message(tabId, {action: 'captureImages', job: jobId, bound, allowGeneric}, expectedOrigin);
    if (Array.isArray(cap?.images)) rawList = cap.images;
  } catch {
    return [];
  }
  const out = [];
  for (let i = 0; i < rawList.length && out.length < 4; i++) {
    const item = rawList[i];
    if (!item) continue;
    if (item.dataUrl && /^data:image\/[a-z0-9.+-]+;base64,/i.test(item.dataUrl) && item.dataUrl.length <= 4 * 1024 * 1024) {
      out.push({
        name: item.name || ('ai-image-' + (out.length + 1) + '.webp'),
        type: item.type || 'image/webp',
        dataUrl: item.dataUrl,
        thumbUrl: item.thumbUrl || item.dataUrl,
        alt: item.alt || '',
        sourceUrl: item.sourceUrl || ''
      });
    } else if (item.needsWorkerFetch && item.sourceUrl) {
      const fetched = await fetchImageAsDataUrl(item.sourceUrl, item.name || ('ai-image-' + (out.length + 1) + '.webp'));
      if (fetched) out.push({...fetched, alt: item.alt || ''});
    }
  }
  return out;
}

function parseCdFilenameInWorker(cdHeader) {
  const h = String(cdHeader || '');
  const utf8 = h.match(/filename\*\s*=\s*UTF-8''([^;\r\n]+)/i);
  if (utf8) {
    try { return decodeURIComponent(utf8[1].trim()).replace(/[\\/:*?"<>|\r\n]+/g, ' ').trim().slice(0, 110); } catch {}
  }
  const plain = h.match(/filename\s*=\s*"?([^";\r\n]+)"?/i);
  if (plain) return plain[1].trim().replace(/[\\/:*?"<>|\r\n]+/g, ' ').trim().slice(0, 110);
  return '';
}

function isTextLikeFileInWorker(name, mime) {
  const t = String(mime || '').toLowerCase();
  if (/^(?:image|audio|video)\//i.test(t) && !t.includes('svg')) return false;
  if (/application\/(?:pdf|zip|gzip|x-tar|vnd\.)/i.test(t)) return false;
  if (t.startsWith('text/') || t.includes('json') || t.includes('xml') || t.includes('javascript') || t.includes('yaml') || t.includes('csv')) {
    return true;
  }
  return /\.(txt|md|markdown|csv|tsv|json|xml|yaml|yml|html|htm|css|js|mjs|cjs|ts|tsx|jsx|py|rpy|lua|sql|sh|bat|ps1|ini|toml|log|srt|svg|rtf)$/i.test(String(name || ''));
}

const STRICT_TEXT_EXT_WORKER_RE = /\.(txt|md|markdown|csv|tsv|json|xml|yaml|yml|html|htm|css|js|mjs|cjs|ts|tsx|jsx|py|rpy|lua|sql|sh|bat|ps1|ini|toml|log|srt|rtf)$/i;

function safeUrlSummary(rawUrl) {
  const u = String(rawUrl || '').trim();
  if (!u) return '';
  if (/^blob:/i.test(u)) return 'blob:' + u.slice(5, 42);
  try {
    const parsed = new URL(u);
    return parsed.origin + parsed.pathname.slice(0, 70);
  } catch {
    return u.split(/[?#]/)[0].slice(0, 80);
  }
}

function sniffMagicMimeWorker(bytes) {
  if (!bytes || bytes.length < 4) return '';
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) return 'image/gif';
  if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'image/webp';
  if (bytes[0] === 0x42 && bytes[1] === 0x4d) return 'image/bmp';
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) return 'application/pdf';
  if (bytes[0] === 0x50 && bytes[1] === 0x4b && (bytes[2] === 0x03 || bytes[2] === 0x05)) return 'application/zip';
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) return 'application/gzip';
  return '';
}

function bytesHexHeadWorker(bytes, len = 8) {
  if (!bytes || !bytes.length) return '';
  let hex = '';
  const n = Math.min(len, bytes.length);
  for (let i = 0; i < n; i++) hex += bytes[i].toString(16).padStart(2, '0');
  return hex;
}

function normalizedTextMimeWorker(name, rawMime) {
  const t = String(rawMime || '').toLowerCase();
  if (t.startsWith('text/') || t.includes('json') || t.includes('xml') || t.includes('javascript') || t.includes('csv')) {
    return rawMime;
  }
  if (/\.md$/i.test(name)) return 'text/markdown;charset=utf-8';
  if (/\.json$/i.test(name)) return 'application/json;charset=utf-8';
  if (/\.csv$/i.test(name)) return 'text/csv;charset=utf-8';
  if (/\.html?$/i.test(name)) return 'text/html;charset=utf-8';
  return 'text/plain;charset=utf-8';
}

function validateFileBytesInWorker(name, rawMime, bytes) {
  if (!bytes || bytes.length === 0) return {ok: false, reason: 'empty'};
  const sniffed = sniffMagicMimeWorker(bytes);
  const headHex = bytesHexHeadWorker(bytes, 8);
  const mime = String(rawMime || 'application/octet-stream').split(';')[0].trim().toLowerCase();
  const wantsText = STRICT_TEXT_EXT_WORKER_RE.test(String(name || '').trim());
  if (/^text\/html/i.test(mime) && !/\.html?$/i.test(name || '')) {
    return {ok: false, reason: 'html-not-file:sz=' + bytes.length + ':hex=' + headHex};
  }
  if (wantsText) {
    if ((/^image\/|^audio\/|^video\//i.test(mime) && !mime.includes('svg')) ||
        (sniffed && (/^image\//.test(sniffed) || sniffed === 'application/pdf' || sniffed === 'application/zip' || sniffed === 'application/gzip'))) {
      return {ok: false, reason: 'mime-mismatch:' + (sniffed || mime) + ':sz=' + bytes.length + ':hex=' + headHex};
    }
    const sampleLen = Math.min(2048, bytes.length);
    const hasUtf16Bom = sampleLen >= 2 && ((bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0xfe && bytes[1] === 0xff));
    if (!hasUtf16Bom) {
      for (let i = 0; i < sampleLen; i++) {
        if (bytes[i] === 0x00) {
          return {ok: false, reason: 'binary-nul-in-text:sz=' + bytes.length + ':hex=' + headHex};
        }
      }
    }
    return {ok: true, mime: normalizedTextMimeWorker(name, mime), headHex, isText: true};
  }
  if (/\.pdf$/i.test(name || '') && /^image\//i.test(sniffed || mime)) {
    return {ok: false, reason: 'pdf-got-image:' + (sniffed || mime)};
  }
  return {ok: true, mime: sniffed || mime || 'application/octet-stream', headHex, isText: isTextLikeFileInWorker(name, sniffed || mime)};
}

function validateDataUrlInWorker(name, rawMime, dataUrl) {
  const s = String(dataUrl || '');
  const comma = s.indexOf(',');
  if (comma < 0) return {ok: false, reason: 'bad-dataurl'};
  const headerMime = (s.slice(0, comma).match(/^data:([^;,]+)/i)?.[1] || rawMime || '').trim();
  const sampleB64 = s.slice(comma + 1, comma + 1 + 2736).replace(/\s+/g, '');
  const padded = sampleB64.slice(0, sampleB64.length - (sampleB64.length % 4));
  try {
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return validateFileBytesInWorker(name, headerMime, bytes);
  } catch {
    return {ok: false, reason: 'b64-decode-fail'};
  }
}

async function fetchFileAsDataUrl(url, fallbackName = 'ai-file.txt', debugLog = null) {
  if (!/^https?:\/\//i.test(url || '')) return null;
  const safeUrl = safeUrlSummary(url);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    let res = await fetch(url, {credentials: 'include', signal: controller.signal}).catch(() => null);
    if (!res || !res.ok) {
      res = await fetch(url, {signal: controller.signal}).catch(() => null);
    }
    if (!res || !res.ok) {
      debugLog?.push('worker-http-' + (res?.status || 'err') + ':' + safeUrl);
      return null;
    }
    const blob = await res.blob();
    if (!blob || blob.size === 0 || blob.size > 6 * 1024 * 1024) {
      debugLog?.push('worker-size-bad:' + (blob?.size || 0) + ':' + safeUrl);
      return null;
    }
    const cdName = parseCdFilenameInWorker(res.headers.get('content-disposition'));
    const name = cdName || fallbackName;
    const rawMime = blob.type || res.headers.get('content-type')?.split(';')[0]?.trim() || 'application/octet-stream';
    const buf = await blob.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const check = validateFileBytesInWorker(name, rawMime, bytes);
    if (!check.ok) {
      debugLog?.push('reject-file:' + check.reason + ':' + safeUrl);
      return null;
    }
    const finalMime = check.mime;
    const b64 = await arrayBufferToBase64(buf);
    const dataUrl = 'data:' + finalMime + ';base64,' + b64;
    let textContent = '';
    if (check.isText && blob.size <= 1024 * 1024) {
      try { textContent = new TextDecoder('utf-8', {fatal: false}).decode(buf).slice(0, 40000); } catch {}
    }
    debugLog?.push('file-ok:sz=' + blob.size + ':' + finalMime.split(';')[0] + ':hex=' + check.headHex + ':' + safeUrl);
    return {name, type: finalMime, size: blob.size, dataUrl, textContent, sourceUrl: url};
  } catch (e) {
    debugLog?.push('worker-fetch-exc:' + (e?.message || 'fail').slice(0, 40));
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function waitForInterceptedDownload(triggerFn, expectedName = '', debugLog = null, timeoutMs = 6500) {
  if (!chrome.downloads?.onCreated?.addListener) return Promise.resolve(null);
  const wantsText = STRICT_TEXT_EXT_WORKER_RE.test(String(expectedName || '').trim());
  return new Promise(resolve => {
    let done = false;
    const finish = item => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try { chrome.downloads.onCreated.removeListener(onCreated); } catch {}
      resolve(item || null);
    };
    const onCreated = dlItem => {
      if (!dlItem) return;
      const url = dlItem.finalUrl || dlItem.url || '';
      if (!url) return;
      const dlMime = String(dlItem.mime || '').toLowerCase();
      const dlFile = String(dlItem.filename || '').split(/[/\\]/).pop() || '';
      const safeUrl = safeUrlSummary(url);
      // 立刻取消落地到使用者的下載資料夾，改由共鳴背景抓取並校驗原檔
      try { chrome.downloads.cancel?.(dlItem.id, () => { try { chrome.downloads.erase?.({id: dlItem.id}); } catch {} }); } catch {}
      // 若目標是純文字檔但攔截到的明確是圖片下載，記下診斷並繼續等待真正文字檔，絕不錯置！
      if (wantsText && (/^image\//i.test(dlMime) || /\.(?:png|jpe?g|webp|gif|bmp)$/i.test(dlFile))) {
        debugLog?.push('skip-dl-img:' + (dlMime || dlFile) + ':' + safeUrl);
        return;
      }
      debugLog?.push('dl-caught:' + (dlMime || 'no-mime') + ':' + (dlFile || 'no-name').slice(0, 28) + ':' + safeUrl);
      finish({id: dlItem.id, url, filename: dlItem.filename || '', mime: dlMime, safeUrl});
    };
    const timer = setTimeout(() => finish(null), timeoutMs);
    chrome.downloads.onCreated.addListener(onCreated);
    Promise.resolve().then(triggerFn).then(res => {
      if (res) {
        if (res.clicked) {
          debugLog?.push('click-hit:' + (res.tag || '') + (res.chain ? '[' + res.chain.slice(0, 36) + ']' : '') + ':' + String(res.textPreview || '').slice(0, 28));
        } else {
          debugLog?.push('click-miss:' + (res.reason || 'not-found'));
          finish(null);
        }
      }
    }).catch(() => finish(null));
  });
}

async function resolveCapturedFiles(tabId, jobId, bound, expectedOrigin, allowGeneric = false) {
  let rawList = [];
  let clickableChips = [];
  let debug = [];
  try {
    const cap = await message(tabId, {action: 'captureFiles', job: jobId, bound, allowGeneric}, expectedOrigin);
    if (Array.isArray(cap?.files)) rawList = cap.files;
    if (Array.isArray(cap?.clickableChips)) clickableChips = cap.clickableChips;
    if (Array.isArray(cap?.debug)) debug = cap.debug;
  } catch (e) {
    return {files: [], debug: ['capture-err:' + (e?.message || 'fail')]};
  }
  const out = [];
  for (let i = 0; i < rawList.length && out.length < 4; i++) {
    const item = rawList[i];
    if (!item) continue;
    const itemName = String(item.name || ('ai-file-' + (out.length + 1) + '.txt')).slice(0, 110);
    if (item.dataUrl && /^data:[^;]*;base64,/i.test(item.dataUrl) && item.dataUrl.length <= 9 * 1024 * 1024) {
      const chk = validateDataUrlInWorker(itemName, item.type, item.dataUrl);
      if (!chk.ok) {
        debug.push('reject-file:page-' + chk.reason + ':' + itemName.slice(0, 28));
        continue;
      }
      out.push({
        name: itemName,
        type: String(chk.mime || item.type || 'application/octet-stream').slice(0, 100),
        size: Number(item.size) || 0,
        dataUrl: item.dataUrl,
        textContent: chk.isText && typeof item.textContent === 'string' ? item.textContent.slice(0, 40000) : '',
        sourceUrl: item.sourceUrl || ''
      });
      continue;
    }
    if (item.sourceUrl) {
      const fetched = await fetchFileAsDataUrl(item.sourceUrl, itemName, debug);
      if (fetched) out.push(fetched);
      else debug.push('worker-fetch-fail:' + itemName.slice(0, 28));
    }
  }

  // 備援層 2（跨平台通用）：若 API 未能直接取檔，實際點擊頁面上 AI 的檔案卡片按鈕並由 chrome.downloads 攔截真實下載網址！
  if (clickableChips.length > 0 && out.length < 4 && chrome.downloads?.onCreated?.addListener) {
    for (const chip of clickableChips) {
      if (out.length >= 4) break;
      if (!chip?.name || out.some(x => x.name.toLowerCase() === chip.name.toLowerCase())) continue;
      const intercepted = await waitForInterceptedDownload(() =>
        message(tabId, {action: 'clickFileChip', job: jobId, name: chip.name, allowGeneric}, expectedOrigin)
      , chip.name, debug, 6500);
      if (!intercepted?.url) {
        debug.push('click-dl-none:' + chip.name.slice(0, 32));
        continue;
      }
      const dlName = (intercepted.filename || '').split(/[/\\]/).pop() || chip.name;
      if (/^blob:/i.test(intercepted.url)) {
        try {
          const blobRes = await message(tabId, {action: 'fetchBlobUrl', url: intercepted.url, name: dlName, allowGeneric}, expectedOrigin);
          if (blobRes?.file?.dataUrl) {
            const chk = validateDataUrlInWorker(blobRes.file.name || dlName, blobRes.file.type, blobRes.file.dataUrl);
            if (!chk.ok) {
              debug.push('reject-file:blob-' + chk.reason + ':' + dlName.slice(0, 28));
              continue;
            }
            out.push({
              ...blobRes.file,
              type: chk.mime || blobRes.file.type,
              textContent: chk.isText ? (blobRes.file.textContent || '') : ''
            });
            debug.push('click-blob-ok:' + dlName.slice(0, 32));
            continue;
          } else if (blobRes?.reason) {
            debug.push('reject-file:blob-' + blobRes.reason);
            continue;
          }
        } catch {}
        debug.push('click-blob-fail:' + dlName.slice(0, 32));
      } else if (/^https?:\/\//i.test(intercepted.url)) {
        const fetched = await fetchFileAsDataUrl(intercepted.url, dlName, debug);
        if (fetched) {
          out.push(fetched);
          debug.push('click-url-ok:' + dlName.slice(0, 32));
        } else {
          debug.push('click-url-fail:' + dlName.slice(0, 32));
        }
      }
    }
  }
  return {files: out, debug: debug.slice(0, 24)};
}

const SCHEDULE_ALARM_NAME = 'resonance-schedule-wake';
const SCHEDULE_META_KEY = 'resonance-schedule-meta';
async function saveScheduleMeta(meta) {
  try {
    if (chrome.storage?.local?.set) await chrome.storage.local.set({[SCHEDULE_META_KEY]: meta});
    else await put(SCHEDULE_META_KEY, meta);
  } catch {}
}
async function loadScheduleMeta() {
  try {
    if (chrome.storage?.local?.get) {
      const obj = await chrome.storage.local.get(SCHEDULE_META_KEY);
      return obj?.[SCHEDULE_META_KEY] || null;
    }
    return await get(SCHEDULE_META_KEY);
  } catch { return null; }
}
async function syncScheduleAlarm(nextAt, sender) {
  const ts = Number(nextAt);
  const valid = Number.isFinite(ts) && ts > 0;
  await saveScheduleMeta({
    tabId: sender?.tab?.id || null,
    windowId: sender?.tab?.windowId || null,
    nextAt: valid ? ts : 0
  });
  try {
    if (chrome.alarms?.clear) await chrome.alarms.clear(SCHEDULE_ALARM_NAME);
    if (valid && chrome.alarms?.create) {
      await chrome.alarms.create(SCHEDULE_ALARM_NAME, {when: Math.max(Date.now() + 2000, ts)});
    }
  } catch {}
  return {ok: true, armed: valid, nextAt: valid ? ts : 0};
}
if (chrome.alarms?.onAlarm?.addListener) {
  chrome.alarms.onAlarm.addListener(async alarm => {
    if (alarm?.name !== SCHEDULE_ALARM_NAME) return;
    try {
      const meta = await loadScheduleMeta();
      let targetTab = null;
      if (Number.isInteger(meta?.tabId)) {
        try {
          const t = await chrome.tabs.get(meta.tabId);
          if (t && (!t.url || t.url.startsWith(SITE) || /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\//i.test(t.url))) {
            targetTab = t;
          }
        } catch {}
      }
      if (!targetTab && chrome.tabs?.query) {
        try {
          const all = await chrome.tabs.query({});
          targetTab = all.find(t => {
            const u = t.url || t.pendingUrl || '';
            return u.startsWith(SITE) || /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\//i.test(u);
          }) || null;
        } catch {}
      }
      if (!targetTab) return;
      try {
        await chrome.tabs.update(targetTab.id, {active: true});
        if (targetTab.windowId) await chrome.windows.update(targetTab.windowId, {focused: true});
      } catch {}
      const ping = async () => {
        try { await chrome.tabs.sendMessage(targetTab.id, {type: 'resonance:scheduleTick'}); } catch {}
      };
      await ping();
      setTimeout(ping, 700);
    } catch {}
  });
}

async function handle(m, sender) {
  dashboard(sender);
  if (m.action === 'hello') return {version:chrome.runtime.getManifest().version,build:'single-execution-diagnostics'};
  if (m.action === 'diagnostics') return {entries:await get('diagnostics:'+sender.tab.id) || []};
  if (m.action === 'fetchUrl') return fetchWebpage(m.url);
  if (m.action === 'mcp') return handleMcp(m);
  if (m.action === 'syncSchedules') return syncScheduleAlarm(m.nextAt, sender);
  if (m.action === 'apiChat') return callOfficialApi(m);
  if (m.action === 'listTabs') return listAiTabs(sender.tab.windowId, m.customAis);
  if (m.action === 'focusSelf') {
    await chrome.tabs.update(sender.tab.id, {active: true});
    if (sender.tab.windowId) await chrome.windows.update(sender.tab.windowId, {focused: true});
    return {ok: true};
  }
  const target = resolveAiTarget(m.ai, m.targetUrl);
  if (!target || !/^[\w-]{1,80}$/.test(m.workspace || '')) throw Error('回合參數不符');
  const scope = 'tab:'+sender.tab.id+':'+m.workspace+':'+m.ai;
  return serial(scope,async () => {
    const expectedOrigin = target.origin;
    const allowGeneric = target.isCustom;
    if (m.action === 'poll' && /^[\w-]{1,80}$/.test(m.job || '')) {
      const previousTab = await get(scope);
      const jobKey = 'job:'+sender.tab.id+':'+m.job;
      const previousJob = await get(jobKey);
      if (!previousTab || !previousJob) {
        const tabId = previousTab ?? m.recoveryTabId;
        if (!Number.isInteger(tabId) || tabId <= 0) throw Error('缺少原回合分頁，請手動貼回答案');
        const tab = await chrome.tabs.get(tabId);
        const address = tab.url || tab.pendingUrl;
        if (address && new URL(address).origin !== expectedOrigin) throw Error('原回合分頁已離開官方網站');
        const proof = await message(tabId, {action:'recover', job:m.job, allowGeneric}, expectedOrigin);
        if (!proof.matched) throw Error('原分頁找不到這個回合，已保留暫停狀態');
        if (previousJob && previousJob.scope !== scope) throw Error('回合歸屬不符');
        await put(scope, tabId);
        await put(jobKey, previousJob || {
          scope, tabId, original:proof.path, bound:isProvisionalPath(proof.path) ? '' : proof.path,
          state:'sent', started:Date.now(), text:'', stableSince:0, lastState:'sent'
        });
      }
    }
    const {tab, reused, skippedNonChatPath} = await aiTab(scope,m.ai,m.action === 'open',{
      resumeUrl:m.resumeUrl,resetTab:m.resetTab,pinnedTabId:m.pinnedTabId,senderWindowId:sender.tab.windowId,targetUrl:m.targetUrl
    });
    if (m.action === 'open') {
      // 沿用舊分頁時也要主動切回前景，避免 Edge 背景分頁休眠／節流造成 probe 或 send 卡住
      if (reused) {
        try {
          await chrome.tabs.update(tab.id,{active:true});
          if (tab.windowId) await chrome.windows.update(tab.windowId,{focused:true});
        } catch {}
      }
      const address = tab.url || tab.pendingUrl || '';
      const out = {tabId:tab.id, reused, url:address, title:tab.title || ''};
      if (skippedNonChatPath) out.skippedNonChatPath = skippedNonChatPath;
      return out;
    }
    if (m.action === 'focus') {
      await chrome.tabs.update(tab.id,{active:true});
      await chrome.windows.update(tab.windowId,{focused:true});
      return {ok:true};
    }
    if (m.action === 'probe') return message(tab.id,{action:'probe', allowGeneric},expectedOrigin);
    if (!/^[\w-]{1,80}$/.test(m.job || '')) throw Error('回合識別碼不符');
    const jobKey = 'job:'+sender.tab.id+':'+m.job;
    if (m.action === 'send') {
      if (typeof m.prompt !== 'string' || m.prompt.length > 100000 || !m.prompt.includes('〔共鳴回合 '+m.job+'〕')) {
        throw Error('提示詞格式不符');
      }
      const images = sanitizeImages(m.images);
      const files = sanitizeFiles(m.files);
      const fileFallbackText = typeof m.fileFallbackText === 'string' ? m.fileFallbackText.slice(0, 40000) : '';
      const existing = await get(jobKey);
      if (existing) {
        if (existing.tabId !== tab.id || existing.scope !== scope) throw Error('回合歸屬不符');
        if (existing.state !== 'failed') return {state:existing.state};
      }
      const prepared = await message(tab.id,{action:'prepare', allowGeneric},expectedOrigin);
      const promptNorm = (m.prompt + (fileFallbackText ? '\n' + fileFallbackText : '')).replace(/[\s\u200b]+/g, '');
      const job = {
        scope,tabId:tab.id,original:prepared.path,
        bound:isProvisionalPath(prepared.path) ? '' : prepared.path,
        promptNorm,
        state:'prepared',started:Date.now(),text:'',stableSince:0,lastState:'prepared'
      };
      await put(jobKey,job);
      let sendRes = null;
      try {
        try {
          sendRes = await message(tab.id,{action:'send',job:m.job,prompt:m.prompt,images,files,fileFallbackText,allowGeneric},expectedOrigin);
        } catch (firstError) {
          if (/無法填入提示詞|\[INPUT_VALUE_RESET\]/.test(firstError.message)) {
            await chrome.tabs.update(tab.id,{active:true});
            await chrome.windows.update(tab.windowId,{focused:true});
            await new Promise(resolve=>setTimeout(resolve,350));
            sendRes = await message(tab.id,{action:'send',job:m.job,prompt:m.prompt,images,files,fileFallbackText,allowGeneric},expectedOrigin);
          } else {
            throw firstError;
          }
        }
        job.state='sent';
        job.error=null;
        await put(jobKey,job);
      } catch(error) {
        job.error=error.message;
        if (!/\[SUBMIT_UNCONFIRMED\]/.test(error.message)) {
          job.state='failed';
        }
        await put(jobKey,job);
        throw error;
      }
      return sendRes?.diagnostic ? {state:job.state,diagnostic:sendRes.diagnostic} : {state:job.state};
    }
    if (m.action === 'poll') {
      const job = await get(jobKey);
      if (!job || job.scope !== scope || job.tabId !== tab.id) throw Error('原回合連線已遺失，請手動貼回答案');
      if (job.state === 'complete') return {state:'complete',text:job.text,images:job.images || undefined};
      const result = await message(tab.id,{action:'poll',job:m.job,bound:job.bound,promptNorm:job.promptNorm || '',allowGeneric},expectedOrigin);
      // 雙重把關：若回傳文字去空白／去自動連結與 Markdown 標記後（>= 6 字）只是本回合送出的提示詞子字串且無圖片，絕不誤當成 AI 回答
      const stripMarkup = s => String(s || '').replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '$1').replace(/[*_~`#>|\[\]()]+/g, '').replace(/[\s\u200b]+/g, '');
      const normCandidate = (result.text || '').replace(/[\s\u200b]+/g, '');
      const plainCandidate = stripMarkup(result.text || '');
      const plainPrompt = job.promptNorm ? stripMarkup(job.promptNorm) : '';
      const imgCount = Number(result.imageCount) || 0;
      const fileCount = Number(result.fileCount) || 0;
      const isPromptEcho = Boolean(
        imgCount === 0 && fileCount === 0 && (
          /^(?:【常駐參考網址：|【MCP\s*(?:資源|工具結果)：|【AI\s*產出純文字檔附錄：|【共鳴暫存站共享檔案|討論紀錄：\s*(?:尚無其他意見)?$|尚無其他意見$)/.test((result.text || '').trim()) ||
          (job.promptNorm && normCandidate.length >= 6 && job.promptNorm.includes(normCandidate)) ||
          (plainPrompt && plainCandidate.length >= 6 && plainPrompt.includes(plainCandidate))
        )
      );
      if (result.state === 'candidate' && isPromptEcho) {
        result.state = 'waiting';
        result.text = '';
        result.reason = 'response-not-found';
      }
      if (result.path && !isProvisionalPath(result.path) && isProvisionalPath(job.bound)) {
        job.bound = result.path;
      }
      const now = Date.now();
      const imgSig = result.imageSignature || '';
      const fileSig = result.fileSignature || '';
      if (result.text !== job.text || imgSig !== (job.imageSignature || '') || fileSig !== (job.fileSignature || '') || result.state !== 'candidate' || job.lastState !== 'candidate' || !job.stableSince) {
        job.stableSince = now;
      }
      job.text = result.text || '';
      job.imageSignature = imgSig;
      job.imageCount = imgCount;
      job.fileSignature = fileSig;
      job.fileCount = fileCount;
      job.lastState = result.state;
      const requiredStableMs = result.completeSignal ? 3800 : 8000;
      const stableMs = now - job.stableSince;
      if (result.state === 'candidate' && (job.text || imgCount > 0 || fileCount > 0) && stableMs >= requiredStableMs) {
        const capturedImages = imgCount > 0
          ? await resolveCapturedImages(tab.id, m.job, job.bound, expectedOrigin, allowGeneric)
          : [];
        const fileRes = fileCount > 0
          ? await resolveCapturedFiles(tab.id, m.job, job.bound, expectedOrigin, allowGeneric)
          : {files: [], debug: []};
        const capturedFiles = fileRes.files || [];
        const fallbackSummary = capturedFiles.length
          ? ('（已產出 ' + capturedFiles.length + ' 個檔案：' + capturedFiles.map(f => f.name).join('、') + '）')
          : (capturedImages.length ? '（已生成 ' + capturedImages.length + ' 張圖片）' : '');
        const finalText = job.text || fallbackSummary;
        job.state='complete';
        job.text = finalText;
        // storage.session 不存過大的完整 dataUrl 以免超限，只回傳給當次呼叫
        await put(jobKey,job);
        const boundPath = !isProvisionalPath(job.bound) ? job.bound : (!isProvisionalPath(result.path) ? result.path : '');
        const conversationUrl = boundPath ? expectedOrigin + boundPath : '';
        const out = {
          state:'complete',
          text:finalText,
          conversationUrl,
          diagnostic:{
            ...result.diagnostic,
            stableMs,
            capturedImages:capturedImages.length,
            capturedFiles:capturedFiles.length,
            ...(fileRes.debug?.length ? {fileCaptureDebug: fileRes.debug} : {})
          }
        };
        if (capturedImages.length) out.images = capturedImages;
        if (capturedFiles.length) out.files = capturedFiles;
        return out;
      }
      await put(jobKey,job);
      if (job.error && result.state === 'waiting') throw Error(job.error);
      return {
        state:result.state === 'candidate' ? 'waiting' : result.state,
        reason:result.reason,
        diagnostic:{...result.diagnostic,stableMs:result.state === 'candidate' ? stableMs : undefined}
      };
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
        ai:typeof message.ai === 'string' ? message.ai.slice(0, 40) : null,
        elapsedMs:Date.now()-started,
        editorSelector:message.action==='probe' ? result?.editorSelector : undefined,
        ambiguous:message.action==='probe' ? result?.ambiguous : undefined,
        reason:result?.reason,
        diagnostic:result?.diagnostic,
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
