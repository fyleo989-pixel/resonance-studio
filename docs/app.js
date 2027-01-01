'use strict';

const $ = id => document.getElementById(id);
const defaultParticipants = ['ChatGPT', 'Claude', 'Gemini'];
const builtinProviders = ['ChatGPT', 'Claude', 'Gemini', 'AI Studio', 'Grok', 'DeepSeek', 'Perplexity', 'Copilot', 'Qwen', 'Kimi', 'Mistral'];
const officialUrls = {
  ChatGPT: 'https://chatgpt.com/',
  Claude: 'https://claude.ai/new',
  Gemini: 'https://gemini.google.com/app',
  'AI Studio': 'https://aistudio.google.com/prompts/new_chat',
  Grok: 'https://grok.com/',
  DeepSeek: 'https://chat.deepseek.com/',
  Perplexity: 'https://www.perplexity.ai/',
  Copilot: 'https://copilot.microsoft.com/',
  Qwen: 'https://chat.qwen.ai/',
  Kimi: 'https://www.kimi.com/',
  Mistral: 'https://chat.mistral.ai/'
};
const defaultModels = {
  ChatGPT: 'gpt-4o',
  Claude: 'claude-sonnet-4-5',
  Gemini: 'gemini-2.5-pro',
  'AI Studio': 'gemini-2.5-pro',
  Grok: 'grok-3',
  DeepSeek: 'deepseek-chat',
  Perplexity: 'sonar',
  Copilot: '',
  Qwen: 'qwen-plus',
  Kimi: 'moonshot-v1-8k',
  Mistral: 'mistral-large-latest'
};
const apiHints = {
  'AI Studio': {label: 'AI Studio（Google AI Studio）', placeholder: 'AIza...'},
  Grok: {label: 'Grok（xAI）', placeholder: 'xai-...'},
  DeepSeek: {label: 'DeepSeek', placeholder: 'sk-...'},
  Perplexity: {label: 'Perplexity', placeholder: 'pplx-...'},
  Qwen: {label: 'Qwen（DashScope）', placeholder: 'sk-...'},
  Kimi: {label: 'Kimi（Moonshot）', placeholder: 'sk-...'},
  Mistral: {label: 'Mistral', placeholder: '...'}
};
const speakerStyles = {
  ChatGPT: {badge: 'GPT', cls: 'ai-chatgpt'},
  Claude: {badge: 'CL', cls: 'ai-claude'},
  Gemini: {badge: '✦', cls: 'ai-gemini'},
  'AI Studio': {badge: 'AS', cls: 'ai-aistudio'},
  Grok: {badge: 'GK', cls: 'ai-grok'},
  DeepSeek: {badge: 'DS', cls: 'ai-deepseek'},
  Perplexity: {badge: 'PX', cls: 'ai-perplexity'},
  Copilot: {badge: 'CP', cls: 'ai-copilot'},
  Qwen: {badge: 'QW', cls: 'ai-qwen'},
  Kimi: {badge: 'KM', cls: 'ai-kimi'},
  Mistral: {badge: 'MS', cls: 'ai-mistral'},
  '你': {badge: '你', cls: 'ai-user'}
};
const key = 'resonance-pages-v1';
const apiStorageKey = 'resonance-api-config-v1';
const customAiStorageKey = 'resonance-custom-ais-v1';
const knowledgeStorageKey = 'resonance-knowledge-v1';
const mcpTokensStorageKey = 'resonance-mcp-tokens-v1';
const scheduleStorageKey = 'resonance-schedules-v1';
const scheduleQueueStorageKey = 'resonance-schedule-queue-v1';
const vaultStorageKey = 'resonance-vault-config-v1';
const DEFAULT_VAULT_URL = 'https://resonance-vault.fyleo989.workers.dev';
const pending = new Map();
const MAX_CONTEXT_CHARS = 12000;
const MAX_SINGLE_MSG_CHARS = 2400;
const MAX_TOTAL_URL_CHARS = 6000;
const MAX_SINGLE_URL_CHARS = 3000;
const MAX_KNOWLEDGE_CHARS = 14000;
const MAX_SINGLE_KNOWLEDGE_CHARS = 5000;
const PINNED_URL_TTL_MS = 15 * 60 * 1000;

let vaultConfig = {
  url: DEFAULT_VAULT_URL,
  key: '',
  autoUpload: true,
  includeText: false,
  filterCurrentRoom: false
};
try {
  const savedVault = JSON.parse(localStorage.getItem(vaultStorageKey));
  if (savedVault && typeof savedVault === 'object') {
    vaultConfig = {
      url: typeof savedVault.url === 'string' && savedVault.url.trim() ? savedVault.url.trim() : DEFAULT_VAULT_URL,
      key: typeof savedVault.key === 'string' ? savedVault.key : '',
      autoUpload: savedVault.autoUpload !== false,
      includeText: Boolean(savedVault.includeText),
      filterCurrentRoom: Boolean(savedVault.filterCurrentRoom)
    };
  }
} catch {}
let vaultFiles = [];
let vaultLoading = false;
let vaultLastError = '';
let vaultLoadedOnce = false;
const vaultTextCache = new Map();

function normalizedVaultBase() {
  const raw = String(vaultConfig.url || '').trim().replace(/\/+$/, '');
  if (!raw) return '';
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:' && !(u.protocol === 'http:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1'))) return '';
    return u.origin;
  } catch {
    return '';
  }
}
function saveVaultConfig() {
  try { localStorage.setItem(vaultStorageKey, JSON.stringify(vaultConfig)); } catch {}
}
function vaultRoomSlug(name) {
  const s = String(name || '').trim().toLowerCase()
    .replace(/[^\w\u4e00-\u9fff-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
  return s || 'general';
}
function getSelectedVaultFiles(r) {
  const ids = Array.isArray(r?.vaultFileIds) ? r.vaultFileIds : [];
  if (!ids.length || !vaultFiles.length) return [];
  const byId = new Map(vaultFiles.map(f => [f.id, f]));
  const out = [];
  for (const id of ids) {
    const f = byId.get(id);
    if (f && !f.archived) out.push(f);
  }
  return out;
}
function ensureVaultSelection(r, fileId) {
  if (!r || !fileId) return;
  r.vaultFileIds = Array.isArray(r.vaultFileIds) ? r.vaultFileIds : [];
  if (!r.vaultFileIds.includes(fileId)) r.vaultFileIds.push(fileId);
}
async function refreshVaultFiles(silent = false) {
  const base = normalizedVaultBase();
  if (!base || typeof fetch !== 'function') return false;
  vaultLoading = true;
  vaultLastError = '';
  renderVaultPanel();
  try {
    const res = await fetch(base + '/api/files?archived=0&limit=150');
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.ok) throw Error(json?.error || ('HTTP ' + res.status));
    vaultFiles = Array.isArray(json.files) ? json.files : [];
    vaultLoadedOnce = true;
    if (!silent) status('已同步雲端暫存站（共 ' + vaultFiles.length + ' 個檔案）');
    return true;
  } catch (err) {
    vaultLastError = err?.message || '連線失敗';
    if (!silent) status('暫存站同步失敗：' + vaultLastError);
    return false;
  } finally {
    vaultLoading = false;
    renderVaultPanel();
    renderAttachments();
  }
}

const PROJECT_TEXT_EXT_RE = /\.(?:rpy|py|md|markdown|txt|json|csv|tsv|ya?ml|xml|html?|css|scss|js|mjs|cjs|ts|tsx|jsx|vue|svelte|lua|sql|sh|ps1|bat|ini|toml|cfg|conf|log|srt|vtt|env|c|cpp|h|hpp|cs|java|kt|go|rs|rb|php)$/i;
const PROJECT_SKIP_PATH_RE = /(?:^|\/)(?:\.git|node_modules|__pycache__|cache|saves|dist|build|\.venv|venv|\.idea|\.vscode)\/|(?:\.rpyc|\.rpyb|\.save|\.pyc|\.pyo|\.DS_Store)$/i;

function getLiveVaultKey() {
  const inputVal = $('vaultKey')?.value;
  if (typeof inputVal === 'string' && inputVal.trim() && inputVal.trim() !== vaultConfig.key) {
    vaultConfig.key = inputVal.trim();
    saveVaultConfig();
  }
  return String(vaultConfig.key || '').trim();
}

async function inflateRawBytes(compressedBytes) {
  if (typeof DecompressionStream !== 'function') {
    throw Error('目前瀏覽器不支援 DecompressionStream，請改用「📂 上傳專案資料夾」');
  }
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  writer.write(compressedBytes);
  writer.close();
  const ab = await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(ab);
}

async function extractProjectFromZip(zipFile) {
  const totalSize = zipFile.size;
  const tailLen = Math.min(totalSize, 65560);
  const tailBuf = await zipFile.slice(totalSize - tailLen, totalSize).arrayBuffer();
  const tailView = new DataView(tailBuf);
  let eocdPos = -1;
  for (let i = tailLen - 22; i >= 0; i--) {
    if (tailView.getUint32(i, true) === 0x06054b50) {
      eocdPos = i;
      break;
    }
  }
  if (eocdPos < 0) throw Error('這不是標準 ZIP 壓縮檔，請改用「📂 上傳專案資料夾」');

  let entryCount = tailView.getUint16(eocdPos + 10, true);
  let cdSize = tailView.getUint32(eocdPos + 12, true);
  let cdOffset = tailView.getUint32(eocdPos + 16, true);

  // 支援 ZIP64（大壓縮檔）
  if (cdOffset === 0xffffffff || cdSize === 0xffffffff || entryCount === 0xffff) {
    const locPos = eocdPos - 20;
    if (locPos >= 0 && tailView.getUint32(locPos, true) === 0x07064b50) {
      const z64Off = Number(tailView.getBigUint64(locPos + 8, true));
      const z64Buf = await zipFile.slice(z64Off, z64Off + 56).arrayBuffer();
      const z64View = new DataView(z64Buf);
      if (z64View.getUint32(0, true) === 0x06064b50) {
        entryCount = Number(z64View.getBigUint64(32, true));
        cdSize = Number(z64View.getBigUint64(40, true));
        cdOffset = Number(z64View.getBigUint64(48, true));
      }
    }
  }

  const cdBuf = await zipFile.slice(cdOffset, cdOffset + cdSize).arrayBuffer();
  const cdView = new DataView(cdBuf);
  const cdBytes = new Uint8Array(cdBuf);
  const utf8 = new TextDecoder('utf-8', {fatal: false});

  const allEntries = [];
  const textCandidates = [];
  let ptr = 0;
  for (let i = 0; i < entryCount && ptr + 46 <= cdBytes.length; i++) {
    if (cdView.getUint32(ptr, true) !== 0x02014b50) break;
    const method = cdView.getUint16(ptr + 10, true);
    const compSize = cdView.getUint32(ptr + 20, true);
    const uncompSize = cdView.getUint32(ptr + 24, true);
    const nameLen = cdView.getUint16(ptr + 28, true);
    const extraLen = cdView.getUint16(ptr + 30, true);
    const commentLen = cdView.getUint16(ptr + 32, true);
    const localOffset = cdView.getUint32(ptr + 42, true);
    const rawPath = utf8.decode(cdBytes.subarray(ptr + 46, ptr + 46 + nameLen)).replace(/\\/g, '/').replace(/^\/+/, '');
    ptr += 46 + nameLen + extraLen + commentLen;
    if (!rawPath || rawPath.endsWith('/')) continue;
    allEntries.push({path: rawPath, size: uncompSize});
    if (PROJECT_TEXT_EXT_RE.test(rawPath) && !PROJECT_SKIP_PATH_RE.test(rawPath) && uncompSize > 0 && uncompSize <= 1024 * 1024 && (method === 0 || method === 8)) {
      textCandidates.push({path: rawPath, method, compSize, uncompSize, localOffset});
    }
  }

  // 逐一僅解壓需要的文字／程式碼檔（不碰音檔、圖片、字型）
  const textEntries = [];
  for (const item of textCandidates.slice(0, 100)) {
    try {
      const lhBuf = await zipFile.slice(item.localOffset, item.localOffset + 30).arrayBuffer();
      const lhView = new DataView(lhBuf);
      if (lhView.getUint32(0, true) !== 0x04034b50) continue;
      const lhNameLen = lhView.getUint16(26, true);
      const lhExtraLen = lhView.getUint16(28, true);
      const dataStart = item.localOffset + 30 + lhNameLen + lhExtraLen;
      const compBuf = await zipFile.slice(dataStart, dataStart + item.compSize).arrayBuffer();
      const compU8 = new Uint8Array(compBuf);
      const plainBytes = item.method === 0 ? compU8 : await inflateRawBytes(compU8);
      const text = utf8.decode(plainBytes);
      if (text.includes('\u0000')) continue;
      textEntries.push({path: item.path, size: plainBytes.byteLength, content: text});
    } catch {}
  }

  const projectName = zipFile.name.replace(/\.zip$/i, '').trim() || '專案包';
  return {projectName, allEntries, textEntries};
}

async function extractProjectFromFolder(fileList) {
  const files = [...(fileList || [])].filter(Boolean);
  if (!files.length) return null;
  const allEntries = [];
  const textEntries = [];
  let rootName = '';
  for (const f of files) {
    const rel = String(f.webkitRelativePath || f.name || '').replace(/\\/g, '/').replace(/^\/+/, '');
    if (!rootName && rel.includes('/')) rootName = rel.split('/')[0];
    allEntries.push({path: rel, size: f.size || 0});
    if (textEntries.length < 100 && PROJECT_TEXT_EXT_RE.test(rel) && !PROJECT_SKIP_PATH_RE.test(rel) && f.size > 0 && f.size <= 1024 * 1024) {
      try {
        const text = await f.text();
        if (!text.includes('\u0000')) {
          textEntries.push({path: rel, size: f.size, content: text});
        }
      } catch {}
    }
  }
  return {projectName: rootName || '專案資料夾', allEntries, textEntries};
}

async function uploadProjectEntriesToVault(projectName, allEntries, textEntries) {
  const base = normalizedVaultBase();
  const keyStr = getLiveVaultKey();
  if (!base) return status('請先設定有效的暫存站網址');
  if (!keyStr) {
    if ($('vaultSettings')) $('vaultSettings').open = true;
    $('vaultKey')?.focus?.();
    return status('請先在「📦 雲端暫存站」填入寫入密鑰');
  }
  if (!textEntries.length) {
    return status('在「' + projectName + '」內沒有找到可讀取的劇本／程式碼文字檔');
  }
  const r = room();
  const safeProj = projectName.replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 48) || 'project';
  textEntries.sort((a, b) => a.path.localeCompare(b.path));
  allEntries.sort((a, b) => a.path.localeCompare(b.path));

  // 統計各副檔名分布，方便 AI 掌握整體專案資源
  const extStats = new Map();
  for (const e of allEntries) {
    const m = e.path.match(/(\.[^./]+)$/);
    const ext = m ? m[1].toLowerCase() : '(無副檔名)';
    const cur = extStats.get(ext) || {count: 0, size: 0};
    cur.count++;
    cur.size += e.size || 0;
    extStats.set(ext, cur);
  }
  const statLines = [...extStats.entries()]
    .sort((a, b) => b[1].size - a[1].size)
    .map(([ext, st]) => `- \`${ext}\`：${st.count} 個（${formatBytes(st.size)}）`);

  const treeDoc = [
    `# 專案結構與素材清單：${projectName}`,
    '',
    `> 共掃描 ${allEntries.length} 個檔案，已抽取 ${textEntries.length} 個劇本／程式碼／文字檔上傳至共鳴暫存站（音訊、字型與編譯快取已自動略過，僅保留路徑清單供 AI 核對檔名）。`,
    '',
    '## 檔案類型統計',
    ...statLines,
    '',
    '## 完整檔案與素材路徑清單',
    ...allEntries.map(e => `- \`${e.path}\`（${formatBytes(e.size)}）`),
    ''
  ].join('\n');

  const bundleLines = [
    `# 專案全劇本與程式碼彙整：${projectName}`,
    '',
    `> 本檔彙整了「${projectName}」全部 ${textEntries.length} 個劇本／程式碼／文件原文，讓所有 AI 透過單一網址即可完整檢視專案內容。`,
    '',
    '## 目錄',
    ...textEntries.map((t, idx) => `${idx + 1}. \`${t.path}\`（${formatBytes(t.size)}）`),
    ''
  ];
  let bundleChars = bundleLines.join('\n').length;
  for (const t of textEntries) {
    if (bundleChars > 900000) {
      bundleLines.push(`\n## ${t.path}\n> （彙整檔已達 900 KB 上限，此檔請改讀暫存站獨立檔案網址）\n`);
      continue;
    }
    const ext = (t.path.match(/\.([^./]+)$/)?.[1] || '').toLowerCase();
    const fenceLang = ext === 'rpy' ? 'python' : (ext === 'md' ? 'markdown' : ext);
    const block = `\n---\n## 檔案：${t.path}（${formatBytes(t.size)}）\n\n\`\`\`${fenceLang}\n${t.content}\n\`\`\`\n`;
    bundleLines.push(block);
    bundleChars += block.length;
  }
  const bundleDoc = bundleLines.join('\n');

  const batchPayload = [
    {
      filename: `${safeProj}_00_專案結構與素材清單.md`,
      content: treeDoc,
      note: `完整目錄樹與素材路徑（共 ${allEntries.length} 檔）`,
      pinned: true
    },
    {
      filename: `${safeProj}_01_全劇本與程式碼彙整.md`,
      content: bundleDoc,
      note: `一次讀取全專案 ${textEntries.length} 個劇本與程式碼檔`,
      pinned: true
    },
    ...textEntries.map(t => ({
      filename: t.path,
      content: t.content,
      note: `來源專案：${projectName}`,
      pinned: false
    }))
  ];

  // 分批上傳（每批最多 40 檔），避免單次 JSON 過大
  let uploadedTotal = 0;
  const keySummaryIds = [];
  for (let i = 0; i < batchPayload.length; i += 40) {
    const chunk = batchPayload.slice(i, i + 40);
    status('正在同步專案到共鳴暫存站（' + Math.min(i + chunk.length, batchPayload.length) + ' / ' + batchPayload.length + ' 檔）…');
    const res = await fetch(base + '/api/project-sync', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', 'X-Vault-Key': keyStr},
      body: JSON.stringify({
        roomName: r.name || projectName,
        source: '專案匯入',
        files: chunk
      })
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.ok) throw Error(json?.error || ('HTTP ' + res.status));
    uploadedTotal += Number(json.count) || chunk.length;
    if (i === 0 && Array.isArray(json.files)) {
      // 自動勾選前兩份精華總覽檔（目錄樹 + 全劇本與程式碼彙整），AI 只需讀這 2 條網址就能看完整專案！
      for (const sf of json.files.slice(0, 2)) {
        if (sf?.id) keySummaryIds.push(sf.id);
      }
    }
  }
  for (const id of keySummaryIds) {
    ensureVaultSelection(r, id);
    vaultTextCache.delete(id);
  }
  save();
  await refreshVaultFiles(true);
  status('專案「' + projectName + '」已同步完成！共上傳 ' + uploadedTotal + ' 個檔案，並已自動掛載「結構清單」與「全劇本程式碼彙整」給所有 AI 讀取！');
}

async function uploadLocalFilesToVault(fileList) {
  const files = [...(fileList || [])].filter(Boolean);
  if (!files.length) return;
  const base = normalizedVaultBase();
  const keyStr = getLiveVaultKey();
  if (!base) return status('請先設定有效的暫存站網址');
  if (!keyStr) {
    if ($('vaultSettings')) $('vaultSettings').open = true;
    $('vaultKey')?.focus?.();
    return status('請先在「📦 雲端暫存站」填入寫入密鑰');
  }
  const r = room();
  let okCount = 0;
  for (const file of files) {
    // 若為 .zip 壓縮檔（特別是大於 10 MB 的遊戲／專案壓縮包），自動智慧解包只抽取劇本／程式碼與完整素材目錄樹！
    if (/\.zip$/i.test(file.name || '')) {
      try {
        status('正在瀏覽器端快速解包 ZIP 專案（自動略過大型音訊與字型）：' + file.name + '…');
        const extracted = await extractProjectFromZip(file);
        if (extracted.textEntries.length > 0) {
          await uploadProjectEntriesToVault(extracted.projectName, extracted.allEntries, extracted.textEntries);
          continue;
        }
      } catch (err) {
        if (file.size > 90 * 1024 * 1024) {
          status('ZIP 解包失敗（' + (err?.message || '未知錯誤') + '），建議改按「📂 上傳專案資料夾」直接選解壓後的資料夾！');
          continue;
        }
      }
    }
    if (file.size > 90 * 1024 * 1024) {
      status('檔案「' + file.name + '」超過 90 MB 上限；若是遊戲專案請改按「📂 上傳專案資料夾」');
      continue;
    }
    try {
      status('正在上傳至共鳴暫存站：' + file.name + '…');
      const fd = new FormData();
      fd.append('file', file, file.name);
      fd.append('roomName', r.name || '共用暫存區');
      fd.append('source', '使用者');
      fd.append('overwrite', '1');
      const res = await fetch(base + '/api/files', {
        method: 'POST',
        headers: {'X-Vault-Key': keyStr},
        body: fd
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) throw Error(json?.error || ('HTTP ' + res.status));
      if (json.file?.id) {
        ensureVaultSelection(r, json.file.id);
        vaultTextCache.delete(json.file.id);
      }
      okCount++;
    } catch (err) {
      status('上傳「' + file.name + '」失敗：' + (err?.message || '未知錯誤'));
    }
  }
  if (okCount > 0) {
    save();
    await refreshVaultFiles(true);
    status('已上傳 ' + okCount + ' 個檔案到雲端暫存站，並自動勾選給本討論室所有 AI 共讀！');
  }
}
async function uploadDeliverableToVault(fileObj, sourceAi, targetRoom = null) {
  const base = normalizedVaultBase();
  const keyStr = String(vaultConfig.key || '').trim();
  if (!base || !keyStr || typeof fetch !== 'function' || !fileObj) return null;
  const r = targetRoom || room();
  const payload = {
    filename: fileObj.name || 'ai-file.txt',
    roomName: r?.name || '共用暫存區',
    source: sourceAi || fileObj.fromAi || 'AI',
    overwrite: true
  };
  if (fileObj.dataUrl && /^data:/i.test(fileObj.dataUrl)) {
    payload.dataUrl = fileObj.dataUrl;
    if (fileObj.type) payload.mimeType = fileObj.type;
  } else if (typeof fileObj.textContent === 'string' && fileObj.textContent) {
    payload.content = fileObj.textContent;
    if (fileObj.type) payload.mimeType = fileObj.type;
  } else {
    return null;
  }
  try {
    const res = await fetch(base + '/api/files', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', 'X-Vault-Key': keyStr},
      body: JSON.stringify(payload)
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.ok || !json.file) return null;
    fileObj.vaultId = json.file.id;
    fileObj.vaultUrl = json.file.directUrl;
    fileObj.vaultViewUrl = json.file.viewUrl;
    if (fileObj.textContent) {
      vaultTextCache.set(json.file.id, {version: json.file.version, text: fileObj.textContent});
    }
    if (r) {
      ensureVaultSelection(r, json.file.id);
      save();
    }
    const idx = vaultFiles.findIndex(x => x.id === json.file.id);
    if (idx >= 0) vaultFiles[idx] = json.file;
    else vaultFiles.unshift(json.file);
    vaultLoadedOnce = true;
    renderVaultPanel();
    return json.file;
  } catch {
    return null;
  }
}
async function patchVaultFile(id, body, label = '已更新暫存站檔案') {
  const base = normalizedVaultBase();
  const keyStr = String(vaultConfig.key || '').trim();
  if (!base || !keyStr) return status('請先輸入暫存站寫入密鑰');
  try {
    const res = await fetch(base + '/api/files/' + encodeURIComponent(id), {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json', 'X-Vault-Key': keyStr},
      body: JSON.stringify(body)
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.ok) throw Error(json?.error || ('HTTP ' + res.status));
    await refreshVaultFiles(true);
    status(label);
  } catch (err) {
    status('暫存站更新失敗：' + (err?.message || '未知錯誤'));
  }
}
async function deleteVaultFile(id, name) {
  if (!confirm('確定要從雲端暫存站永久刪除「' + name + '」嗎？')) return;
  const base = normalizedVaultBase();
  const keyStr = String(vaultConfig.key || '').trim();
  if (!base || !keyStr) return status('請先輸入暫存站寫入密鑰');
  try {
    const res = await fetch(base + '/api/files/' + encodeURIComponent(id), {
      method: 'DELETE',
      headers: {'X-Vault-Key': keyStr}
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.ok) throw Error(json?.error || ('HTTP ' + res.status));
    for (const rm of data.rooms) {
      if (Array.isArray(rm.vaultFileIds)) rm.vaultFileIds = rm.vaultFileIds.filter(x => x !== id);
    }
    vaultTextCache.delete(id);
    save();
    await refreshVaultFiles(true);
    status('已從暫存站刪除：' + name);
  } catch (err) {
    status('刪除失敗：' + (err?.message || '未知錯誤'));
  }
}
async function ensureSelectedVaultTexts(r) {
  if (!vaultConfig.includeText || typeof fetch !== 'function') return;
  const selected = getSelectedVaultFiles(r).filter(f => f.isText && f.sizeBytes <= 512 * 1024);
  for (const f of selected) {
    const cached = vaultTextCache.get(f.id);
    if (cached && cached.version === f.version) continue;
    try {
      const res = await fetch(f.directUrl);
      if (res.ok) {
        const txt = await res.text();
        vaultTextCache.set(f.id, {version: f.version, text: txt.slice(0, 32000)});
      }
    } catch {}
  }
}
function buildVaultSharedBlock(r, budget = 26000) {
  const selected = getSelectedVaultFiles(r);
  if (!selected.length) return '';
  const lines = [
    '【共鳴暫存站共享檔案（所有參與 AI 共讀同一份雲端檔案，免重複上傳）】'
  ];
  let rem = budget;
  selected.forEach((f, idx) => {
    const meta = ['v' + (f.version || 1), formatBytes(f.sizeBytes), '來源：' + (f.source || '使用者')];
    if (f.note) meta.push(f.note);
    lines.push((idx + 1) + '. ' + f.filename + '（' + meta.join(' · ') + '）');
    lines.push('   直讀網址：' + f.directUrl);
    if (vaultConfig.includeText && f.isText && rem > 300) {
      const cached = vaultTextCache.get(f.id);
      const body = (cached?.text || '').trim();
      if (body) {
        const take = Math.min(20000, rem);
        const excerpt = body.slice(0, take);
        rem -= excerpt.length;
        lines.push('   【純文字保底內容：' + f.filename + '】\n' + excerpt + (body.length > take ? '\n…（全文請讀上方直讀網址）' : ''));
      }
    }
  });
  return lines.join('\n');
}
let lastVaultRenderSig = '';
function renderVaultPanel() {
  const listEl = $('vaultFileList');
  if (!listEl) return;
  const r = room();
  const base = normalizedVaultBase();
  if ($('vaultUrl') && $('vaultUrl').value !== vaultConfig.url) $('vaultUrl').value = vaultConfig.url;
  if ($('vaultKey') && $('vaultKey').value !== vaultConfig.key) $('vaultKey').value = vaultConfig.key;
  if ($('vaultAutoUpload')) $('vaultAutoUpload').checked = Boolean(vaultConfig.autoUpload);
  if ($('vaultIncludeText')) $('vaultIncludeText').checked = Boolean(vaultConfig.includeText);
  if ($('vaultFilterRoom')) $('vaultFilterRoom').checked = Boolean(vaultConfig.filterCurrentRoom);
  if ($('vaultOpenLink')) $('vaultOpenLink').href = base ? (base + '/') : DEFAULT_VAULT_URL;

  const selectedIds = new Set(Array.isArray(r?.vaultFileIds) ? r.vaultFileIds : []);
  const activeSelectedCount = vaultFiles.filter(f => !f.archived && selectedIds.has(f.id)).length;
  if ($('vaultBadge')) {
    if (activeSelectedCount > 0) {
      $('vaultBadge').hidden = false;
      $('vaultBadge').textContent = '已選 ' + activeSelectedCount;
    } else if (vaultFiles.length > 0) {
      $('vaultBadge').hidden = false;
      $('vaultBadge').textContent = vaultFiles.length + ' 檔';
    } else {
      $('vaultBadge').hidden = true;
    }
  }
  if ($('vaultStatus')) {
    $('vaultStatus').textContent = vaultLoading
      ? '正在同步暫存站…'
      : vaultLastError
        ? ('⚠ 連線異常：' + vaultLastError)
        : (vaultLoadedOnce
          ? ('已連線暫存站 · 勾選檔案即可讓本討論室 AI 直接讀網址（已勾選 ' + activeSelectedCount + ' 個）')
          : '點擊「↻ 同步」載入暫存站檔案');
  }

  const currentSlug = vaultRoomSlug(r?.name || '');
  const visibleFiles = vaultConfig.filterCurrentRoom
    ? vaultFiles.filter(f => f.roomSlug === currentSlug || selectedIds.has(f.id))
    : vaultFiles;

  // 若清單資料與勾選狀態沒有變化，跳過 DOM 重建以維持極速反應
  const sig = [
    r?.id || '',
    Boolean(data.run),
    vaultLoadedOnce,
    vaultConfig.filterCurrentRoom,
    [...selectedIds].sort().join(','),
    visibleFiles.map(f => f.id + ':' + f.version + ':' + (f.pinned ? 1 : 0)).join('|')
  ].join('#');
  if (sig === lastVaultRenderSig) return;
  lastVaultRenderSig = sig;

  listEl.replaceChildren();
  if (!visibleFiles.length) {
    listEl.append(node('div', 'muted kb-mini', vaultLoadedOnce ? '目前暫存站尚無檔案，可直接按上方「⬆ 上傳檔案／ZIP」。' : '尚無清單。'));
    return;
  }

  const buildVaultCard = f => {
    const isSel = selectedIds.has(f.id);
    const card = node('div', 'kb-card' + (isSel ? ' vault-selected' : ''));
    const top = node('div', 'kb-card-top');
    const label = node('label', 'kb-card-check');
    const cb = node('input');
    cb.type = 'checkbox';
    cb.checked = isSel;
    cb.disabled = !!data.run;
    cb.onchange = () => {
      r.vaultFileIds = Array.isArray(r.vaultFileIds) ? r.vaultFileIds : [];
      if (cb.checked) {
        if (!r.vaultFileIds.includes(f.id)) r.vaultFileIds.push(f.id);
      } else {
        r.vaultFileIds = r.vaultFileIds.filter(x => x !== f.id);
      }
      save();
      renderVaultPanel();
      renderAttachments();
      if (cb.checked && vaultConfig.includeText && f.isText) ensureSelectedVaultTexts(r);
    };
    const nameSpan = node('span', '', (f.pinned ? '📌 ' : '') + fileIconFor(f.filename, f.mimeType) + ' ' + f.filename);
    nameSpan.title = f.filename + '\n' + f.directUrl;
    label.append(cb, nameSpan);

    const acts = node('div', 'kb-card-actions');
    const copyBtn = node('button', 'mini-btn', '📋');
    copyBtn.type = 'button';
    copyBtn.title = '複製 AI 直讀網址';
    copyBtn.onclick = () => copyText(f.directUrl, '已複製暫存站直讀網址：' + f.filename);
    const openBtn = node('a', 'mini-btn', '👁');
    openBtn.href = f.viewUrl;
    openBtn.target = '_blank';
    openBtn.rel = 'noopener';
    openBtn.title = '開啟預覽頁';
    const arcBtn = node('button', 'mini-btn', '📦');
    arcBtn.type = 'button';
    arcBtn.title = '封存此檔（隱藏不給 AI 讀）';
    arcBtn.disabled = !!data.run;
    arcBtn.onclick = () => patchVaultFile(f.id, {archived: true}, '已封存：' + f.filename);
    const delBtn = node('button', 'mini-btn', '×');
    delBtn.type = 'button';
    delBtn.title = '從暫存站永久刪除';
    delBtn.disabled = !!data.run;
    delBtn.onclick = () => deleteVaultFile(f.id, f.filename);
    acts.append(copyBtn, openBtn, arcBtn, delBtn);
    top.append(label, acts);

    const metaParts = [f.roomName || '共用', 'v' + (f.version || 1), formatBytes(f.sizeBytes), f.source || '使用者'];
    card.append(top, node('div', 'kb-card-meta', metaParts.join(' · ')));
    return card;
  };

  // 優先直接顯示「已勾選／已釘選」檔案 + 前 6 個最近檔，其餘專案子檔收折於 <details>，大幅降低 DOM 負擔
  const primary = [];
  const rest = [];
  for (const f of visibleFiles) {
    if (selectedIds.has(f.id) || f.pinned || primary.length < 8) primary.push(f);
    else rest.push(f);
  }
  for (const f of primary) listEl.append(buildVaultCard(f));
  if (rest.length > 0) {
    const more = node('details', 'vault-more-box');
    more.append(node('summary', '', '展開其餘 ' + rest.length + ' 個專案／暫存檔案'));
    let expandedRendered = false;
    more.ontoggle = () => {
      if (more.open && !expandedRendered) {
        expandedRendered = true;
        for (const f of rest) more.append(buildVaultCard(f));
      }
    };
    listEl.append(more);
  }
}

let knowledge = {pinnedUrls: [], mcpServers: [], mcpSnippets: []};
try {
  const savedKb = JSON.parse(localStorage.getItem(knowledgeStorageKey));
  if (savedKb && typeof savedKb === 'object') {
    knowledge = {
      pinnedUrls: Array.isArray(savedKb.pinnedUrls) ? savedKb.pinnedUrls.filter(x => x && typeof x.url === 'string') : [],
      mcpServers: Array.isArray(savedKb.mcpServers) ? savedKb.mcpServers.filter(x => x && typeof x.url === 'string') : [],
      mcpSnippets: Array.isArray(savedKb.mcpSnippets) ? savedKb.mcpSnippets.filter(x => x && typeof x.text === 'string') : []
    };
  }
} catch {}
let mcpTokens = {};
try {
  const savedTokens = JSON.parse(localStorage.getItem(mcpTokensStorageKey));
  if (savedTokens && typeof savedTokens === 'object') mcpTokens = savedTokens;
} catch {}
function saveKnowledge() {
  try {
    const safe = {
      pinnedUrls: (knowledge.pinnedUrls || []).slice(0, 30).map(u => ({
        id: u.id, title: u.title || '', url: u.url, enabled: u.enabled !== false,
        text: (u.text || '').slice(0, 12000), fetchedAt: Number(u.fetchedAt) || 0, error: u.error || ''
      })),
      mcpServers: (knowledge.mcpServers || []).slice(0, 15).map(s => ({
        id: s.id, name: s.name || '', url: s.url, enabled: s.enabled !== false,
        serverInfo: s.serverInfo || null,
        lastSyncAt: Number(s.lastSyncAt) || 0,
        lastError: s.lastError || '',
        resources: Array.isArray(s.resources) ? s.resources.slice(0, 60).map(r => ({
          uri: r.uri, name: r.name || r.uri, description: r.description || '',
          enabled: Boolean(r.enabled), text: (r.text || '').slice(0, 12000), fetchedAt: Number(r.fetchedAt) || 0
        })) : [],
        tools: Array.isArray(s.tools) ? s.tools.slice(0, 50).map(t => ({
          name: t.name, description: t.description || ''
        })) : []
      })),
      mcpSnippets: (knowledge.mcpSnippets || []).slice(0, 20).map(sn => ({
        id: sn.id, serverName: sn.serverName || '', toolName: sn.toolName || '',
        enabled: sn.enabled !== false, text: (sn.text || '').slice(0, 12000), createdAt: Number(sn.createdAt) || 0
      }))
    };
    localStorage.setItem(knowledgeStorageKey, JSON.stringify(safe));
  } catch {}
}
function saveMcpTokens() {
  try { localStorage.setItem(mcpTokensStorageKey, JSON.stringify(mcpTokens)); } catch {}
}

function computeNextRunAt(sched, fromMs = Date.now()) {
  if (!sched || !sched.enabled) return 0;
  if (sched.type === 'once') {
    const ts = Number(sched.runAt) || 0;
    return ts > fromMs ? ts : 0;
  }
  if (sched.type === 'daily') {
    const parts = String(sched.dailyTime || '09:00').split(':');
    const hh = Math.max(0, Math.min(23, parseInt(parts[0], 10) || 0));
    const mm = Math.max(0, Math.min(59, parseInt(parts[1], 10) || 0));
    const d = new Date(fromMs);
    d.setHours(hh, mm, 0, 0);
    if (d.getTime() <= fromMs + 3000) d.setDate(d.getDate() + 1);
    return d.getTime();
  }
  const mins = Math.max(5, Math.min(1440, parseInt(sched.intervalMinutes, 10) || 60));
  return fromMs + mins * 60 * 1000;
}
function formatDateTimeLocal(ms) {
  const d = new Date(ms);
  const pad = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}
function formatScheduleTime(ms) {
  if (!ms || !Number.isFinite(ms)) return '未排定';
  const d = new Date(ms);
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  const hhmm = pad(d.getHours()) + ':' + pad(d.getMinutes());
  const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  if (sameDay(d, now)) return '今天 ' + hhmm;
  if (sameDay(d, tomorrow)) return '明天 ' + hhmm;
  return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + hhmm;
}
function describeScheduleRule(sched) {
  if (sched.type === 'daily') return '每天 ' + (sched.dailyTime || '09:00');
  if (sched.type === 'interval') return '每 ' + (Math.max(5, Math.min(1440, parseInt(sched.intervalMinutes, 10) || 60))) + ' 分鐘';
  return '單次 ' + formatScheduleTime(sched.runAt);
}
let schedules = [];
try {
  const savedSched = JSON.parse(localStorage.getItem(scheduleStorageKey));
  if (Array.isArray(savedSched)) {
    const nowInit = Date.now();
    schedules = savedSched
      .filter(s => s && typeof s.id === 'string' && typeof s.roomId === 'string' && typeof s.prompt === 'string')
      .slice(0, 50)
      .map(s => {
        const type = ['once', 'daily', 'interval'].includes(s.type) ? s.type : 'once';
        const enabled = s.enabled !== false;
        const item = {
          id: s.id,
          roomId: s.roomId,
          type,
          runAt: Number(s.runAt) || 0,
          dailyTime: typeof s.dailyTime === 'string' && /^\d{1,2}:\d{2}$/.test(s.dailyTime) ? s.dailyTime : '09:00',
          intervalMinutes: Math.max(5, Math.min(1440, parseInt(s.intervalMinutes, 10) || 60)),
          prompt: s.prompt.slice(0, 6000),
          enabled,
          nextRunAt: Number(s.nextRunAt) || 0,
          lastRunAt: Number(s.lastRunAt) || 0,
          lastStatus: typeof s.lastStatus === 'string' ? s.lastStatus.slice(0, 120) : '',
          createdAt: Number(s.createdAt) || nowInit
        };
        if (item.enabled && !item.nextRunAt) {
          item.nextRunAt = computeNextRunAt(item, nowInit);
          if (item.type === 'once' && !item.nextRunAt) item.enabled = false;
        }
        return item;
      });
  }
} catch {}
let scheduleQueue = [];
try {
  const savedQueue = JSON.parse(localStorage.getItem(scheduleQueueStorageKey));
  if (Array.isArray(savedQueue)) {
    scheduleQueue = savedQueue
      .filter(q => q && typeof q.roomId === 'string' && typeof q.prompt === 'string')
      .slice(0, 30);
  }
} catch {}
function syncSchedulesToConnector() {
  if (!connection || compareVersion(connectorVersion, '0.10.0') < 0) return;
  let earliest = 0;
  if (scheduleQueue.length > 0) {
    earliest = Date.now() + 2000;
  } else {
    for (const s of schedules) {
      if (s.enabled && s.nextRunAt > 0 && (!earliest || s.nextRunAt < earliest)) {
        earliest = s.nextRunAt;
      }
    }
  }
  rpc('syncSchedules', {nextAt: earliest}, 3000).catch(() => {});
}
function saveSchedules() {
  try {
    localStorage.setItem(scheduleStorageKey, JSON.stringify(schedules.slice(0, 50)));
    localStorage.setItem(scheduleQueueStorageKey, JSON.stringify(scheduleQueue.slice(0, 30)));
  } catch {}
  syncSchedulesToConnector();
}

let customAis = [];
try {
  const savedCustom = JSON.parse(localStorage.getItem(customAiStorageKey));
  if (Array.isArray(savedCustom)) {
    customAis = savedCustom
      .filter(item => item && typeof item.name === 'string' && typeof item.url === 'string')
      .map(item => ({name: item.name.trim().slice(0, 40), url: item.url.trim()}))
      .filter(item => item.name && item.url && !builtinProviders.includes(item.name));
  }
} catch {}
function saveCustomAis() {
  try { localStorage.setItem(customAiStorageKey, JSON.stringify(customAis)); } catch {}
}
function allProviders() {
  return [...builtinProviders, ...customAis.map(x => x.name)];
}
function isCustomAi(ai) {
  return !builtinProviders.includes(ai);
}
function getOfficialUrl(ai) {
  if (officialUrls[ai]) return officialUrls[ai];
  const found = customAis.find(x => x.name === ai);
  return found ? found.url : '';
}
function supportsOfficialApi(ai) {
  return ['ChatGPT', 'Claude', 'Gemini', 'AI Studio', 'Grok', 'DeepSeek', 'Perplexity', 'Qwen', 'Kimi', 'Mistral'].includes(ai);
}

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
      website: '0.12.2', steps: localDiagnostics, connector: result.entries
    }, null, 2);
  } catch (error) {
    logStep({action: 'diagnostics', error: error.message});
  }
}

let apiConfig = {};
for (const ai of builtinProviders) {
  apiConfig[ai] = {apiKey: '', model: defaultModels[ai] || ''};
}
function ensureApiConfig(ai) {
  if (!apiConfig[ai]) apiConfig[ai] = {apiKey: '', model: defaultModels[ai] || ''};
  return apiConfig[ai];
}
try {
  const savedApi = JSON.parse(localStorage.getItem(apiStorageKey));
  if (savedApi && typeof savedApi === 'object') {
    for (const ai of allProviders()) {
      if (savedApi[ai] && typeof savedApi[ai] === 'object') {
        apiConfig[ai] = {
          apiKey: typeof savedApi[ai].apiKey === 'string' ? savedApi[ai].apiKey : '',
          model: typeof savedApi[ai].model === 'string' && savedApi[ai].model.trim()
            ? savedApi[ai].model.trim()
            : (defaultModels[ai] || '')
        };
      }
    }
  }
} catch {}
function saveApiConfig() {
  try { localStorage.setItem(apiStorageKey, JSON.stringify(apiConfig)); } catch {}
}

let connection = false;
let connectorVersion = '';
let availableTabs = {};
for (const ai of builtinProviders) availableTabs[ai] = [];
let moreAisOpen = false;
const expandedAiSettings = new Set();
let dragInsertAfter = false;
let lastMsgRoomId = '';
let lastMsgCount = -1;
let lastMsgRef = null;
let working = false;
let execution = 0;
let draftUrls = [];
let draftImages = [];
let draftFiles = [];
let manualFiles = [];
let draggingAi = null;

const MAX_ROUNDS = 20;
function clampRounds(v) {
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(MAX_ROUNDS, n);
}

const uuid = () => crypto.randomUUID();
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function normalizeOrder(order, participants) {
  const valid = allProviders();
  const seen = new Set();
  const merged = [];
  for (const list of [order, participants, valid]) {
    if (!Array.isArray(list)) continue;
    for (const p of list) {
      if (valid.includes(p) && !seen.has(p)) {
        seen.add(p);
        merged.push(p);
      }
    }
  }
  return merged;
}

function normalizeAiModes(rawModes, fallbackMode) {
  const fb = ['auto', 'manual', 'api'].includes(fallbackMode) ? fallbackMode : 'auto';
  const out = {};
  for (const ai of allProviders()) {
    const v = rawModes?.[ai];
    out[ai] = ['auto', 'manual', 'api'].includes(v) ? v : fb;
  }
  return out;
}

function normalizeAiState(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const ai of allProviders()) {
    const s = raw[ai];
    if (s && typeof s === 'object') {
      out[ai] = {
        lastSyncedCount: Number.isInteger(s.lastSyncedCount) && s.lastSyncedCount >= 0 ? s.lastSyncedCount : 0,
        conversationUrl: typeof s.conversationUrl === 'string' ? s.conversationUrl : '',
        lastBackground: typeof s.lastBackground === 'string' ? s.lastBackground : '',
        pinnedTabId: Number.isInteger(s.pinnedTabId) && s.pinnedTabId > 0 ? s.pinnedTabId : null,
        pinnedTabTitle: typeof s.pinnedTabTitle === 'string' ? s.pinnedTabTitle : '',
        lastTabId: Number.isInteger(s.lastTabId) && s.lastTabId > 0 ? s.lastTabId : null
      };
    }
  }
  return out;
}

function getAiMode(r, ai) {
  return r?.aiModes?.[ai] || (r?.mode === 'manual' ? 'manual' : 'auto');
}

function computeAggregateMode(r) {
  const list = r.participants.length ? r.participants : defaultParticipants;
  const first = getAiMode(r, list[0]);
  return list.every(ai => getAiMode(r, ai) === first) ? first : 'mixed';
}

function fresh() {
  const now = Date.now();
  const aiModes = {};
  for (const ai of allProviders()) aiModes[ai] = 'auto';
  return {
    id: uuid(), name: '新討論室', messages: [],
    order: allProviders(), participants: [...defaultParticipants],
    aiModes,
    flow: 'return', rounds: 1, mode: 'auto',
    replyLength: 'standard', reuseChats: true,
    sessionId: uuid(), aiState: {},
    memory: '', decision: '', locked: false,
    pinned: false, pinnedAt: 0, createdAt: now, updatedAt: now
  };
}
function touchRoom(r) {
  if (!r) return;
  r.updatedAt = Date.now();
}
function sortedRooms() {
  return [...data.rooms].sort((a, b) => {
    const ap = a.pinned ? 1 : 0;
    const bp = b.pinned ? 1 : 0;
    if (ap !== bp) return bp - ap;
    const at = Number(a.updatedAt) || Number(a.createdAt) || 0;
    const bt = Number(b.updatedAt) || Number(b.createdAt) || 0;
    if (at !== bt) return bt - at;
    return (Number(b.pinnedAt) || 0) - (Number(a.pinnedAt) || 0);
  });
}
let roomMenuTargetId = null;
function closeRoomMenu() {
  roomMenuTargetId = null;
  if ($('roomMenu')) $('roomMenu').hidden = true;
}
function renameRoomById(roomId) {
  const target = data.rooms.find(x => x.id === roomId);
  if (!target) return;
  const next = typeof prompt === 'function' ? prompt('請輸入新的討論室名稱：', target.name) : null;
  if (next === null) return;
  const trimmed = next.trim();
  if (!trimmed) return status('討論室名稱不可為空');
  target.name = trimmed.slice(0, 60);
  save();
  render();
  status('已將討論室重新命名為「' + target.name + '」');
}
function openRoomMenu(item, x, y) {
  const menu = $('roomMenu');
  if (!menu || !item) return;
  roomMenuTargetId = item.id;
  if ($('roomMenuPin')) $('roomMenuPin').textContent = item.pinned ? '📌 取消釘選' : '📌 釘選到最上方';
  if ($('roomMenuDelete')) $('roomMenuDelete').disabled = data.rooms.length <= 1 || Boolean(data.run);
  menu.hidden = false;
  const vw = typeof window !== 'undefined' && window.innerWidth ? window.innerWidth : 1200;
  const vh = typeof window !== 'undefined' && window.innerHeight ? window.innerHeight : 800;
  const left = Math.max(8, Math.min(x, vw - 176));
  const top = Math.max(8, Math.min(y, vh - 140));
  menu.style.left = left + 'px';
  menu.style.top = top + 'px';
}

function validate(input) {
  if (!input || !Array.isArray(input.rooms) || !input.rooms.length || input.rooms.length > 500) {
    throw Error('備份格式不符');
  }
  if (Array.isArray(input.customAis)) {
    const existing = new Set(customAis.map(x => x.name));
    let added = false;
    for (const item of input.customAis) {
      if (!item || typeof item.name !== 'string' || typeof item.url !== 'string') continue;
      const name = item.name.trim().slice(0, 40);
      const url = item.url.trim();
      if (name && url && !builtinProviders.includes(name) && !existing.has(name)) {
        customAis.push({name, url});
        existing.add(name);
        added = true;
      }
    }
    if (added) saveCustomAis();
  }
  if (input.knowledge && typeof input.knowledge === 'object') {
    const k = input.knowledge;
    let changed = false;
    if (Array.isArray(k.pinnedUrls)) {
      const seenUrl = new Set(knowledge.pinnedUrls.map(x => x.url));
      for (const u of k.pinnedUrls) {
        if (u && typeof u.url === 'string' && !seenUrl.has(u.url)) {
          knowledge.pinnedUrls.push({
            id: u.id || uuid(), title: u.title || u.url, url: u.url,
            enabled: u.enabled !== false, text: typeof u.text === 'string' ? u.text.slice(0, 12000) : '',
            fetchedAt: Number(u.fetchedAt) || 0, error: ''
          });
          seenUrl.add(u.url);
          changed = true;
        }
      }
    }
    if (Array.isArray(k.mcpServers)) {
      const seenMcp = new Set(knowledge.mcpServers.map(x => x.url));
      for (const s of k.mcpServers) {
        if (s && typeof s.url === 'string' && !seenMcp.has(s.url)) {
          knowledge.mcpServers.push({
            id: s.id || uuid(), name: s.name || s.url, url: s.url,
            enabled: s.enabled !== false, serverInfo: s.serverInfo || null,
            lastSyncAt: Number(s.lastSyncAt) || 0, lastError: '',
            resources: Array.isArray(s.resources) ? s.resources : [],
            tools: Array.isArray(s.tools) ? s.tools : []
          });
          seenMcp.add(s.url);
          changed = true;
        }
      }
    }
    if (changed) saveKnowledge();
  }
  if (Array.isArray(input.schedules)) {
    const seenSched = new Set(schedules.map(x => x.id));
    let schedChanged = false;
    for (const s of input.schedules) {
      if (!s || typeof s.roomId !== 'string' || typeof s.prompt !== 'string') continue;
      const id = typeof s.id === 'string' && s.id ? s.id : uuid();
      if (seenSched.has(id)) continue;
      const type = ['once', 'daily', 'interval'].includes(s.type) ? s.type : 'once';
      const item = {
        id, roomId: s.roomId, type,
        runAt: Number(s.runAt) || 0,
        dailyTime: typeof s.dailyTime === 'string' && /^\d{1,2}:\d{2}$/.test(s.dailyTime) ? s.dailyTime : '09:00',
        intervalMinutes: Math.max(5, Math.min(1440, parseInt(s.intervalMinutes, 10) || 60)),
        prompt: s.prompt.slice(0, 6000),
        enabled: s.enabled !== false,
        nextRunAt: Number(s.nextRunAt) || 0,
        lastRunAt: Number(s.lastRunAt) || 0,
        lastStatus: typeof s.lastStatus === 'string' ? s.lastStatus.slice(0, 120) : '',
        createdAt: Number(s.createdAt) || Date.now()
      };
      if (item.enabled && (!item.nextRunAt || item.nextRunAt < Date.now())) {
        item.nextRunAt = computeNextRunAt(item, Date.now());
        if (item.type === 'once' && !item.nextRunAt) item.enabled = false;
      }
      schedules.push(item);
      seenSched.add(id);
      schedChanged = true;
    }
    if (schedChanged) saveSchedules();
  }
  const validAis = allProviders();
  const rooms = input.rooms.map((r, idx) => {
    if (typeof r.id !== 'string' || typeof r.name !== 'string' ||
        !Array.isArray(r.messages) || !Array.isArray(r.participants)) throw Error('討論室格式不符');
    if (r.messages.some(m => typeof m.text !== 'string' || typeof m.ai !== 'string')) throw Error('回答格式不符');
    const order = normalizeOrder(r.order, r.participants);
    const chosen = new Set(r.participants.filter(p => validAis.includes(p)));
    const participants = order.filter(p => chosen.has(p));
    const aiModes = normalizeAiModes(r.aiModes, r.mode);
    const fallbackTs = idx + 1;
    const createdAt = Number.isFinite(Number(r.createdAt)) && Number(r.createdAt) > 0 ? Number(r.createdAt) : fallbackTs;
    const updatedAt = Number.isFinite(Number(r.updatedAt)) && Number(r.updatedAt) > 0 ? Number(r.updatedAt) : createdAt;
    return {
      ...fresh(), ...r, order, participants, aiModes,
      flow: ['relay', 'return', 'independent'].includes(r.flow) ? r.flow : 'relay',
      rounds: clampRounds(r.rounds),
      mode: ['auto', 'manual', 'api', 'mixed'].includes(r.mode) ? r.mode : 'auto',
      replyLength: ['concise', 'standard', 'detailed'].includes(r.replyLength) ? r.replyLength : 'standard',
      reuseChats: r.reuseChats !== false,
      sessionId: typeof r.sessionId === 'string' && /^[\w-]{1,80}$/.test(r.sessionId) ? r.sessionId : uuid(),
      aiState: normalizeAiState(r.aiState),
      memory: typeof r.memory === 'string' ? r.memory : '',
      decision: typeof r.decision === 'string' ? r.decision : '',
      locked: !!r.locked,
      pinned: !!r.pinned,
      pinnedAt: Number.isFinite(Number(r.pinnedAt)) ? Number(r.pinnedAt) : 0,
      createdAt,
      updatedAt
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
        Array.isArray(stored.run.queue) && stored.run.queue.every(t => allProviders().includes(t.ai))) {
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
  // 寫入 localStorage 時不保存大型二進位檔案與大圖原檔 dataUrl，保留輕量 thumbUrl 與純文字 textContent 避免超過 5MB 儲存上限
  const stripImages = list => Array.isArray(list)
    ? list.map(({id, name, type, thumbUrl, fromAi, alt}) => ({id, name, type, thumbUrl, fromAi, alt}))
    : undefined;
  const stripFiles = list => Array.isArray(list)
    ? list.map(({id, name, type, size, fromAi, textContent, sourceUrl}) => ({
        id, name, type, size, fromAi,
        ...(typeof textContent === 'string' && textContent ? {textContent: textContent.slice(0, 12000)} : {}),
        ...(sourceUrl ? {sourceUrl} : {})
      }))
    : undefined;
  const roomsSafe = Array.isArray(data.rooms)
    ? data.rooms.map(rm => ({
        ...rm,
        messages: Array.isArray(rm.messages)
          ? rm.messages.map(m => {
              const hasImgs = Array.isArray(m.images) && m.images.length;
              const hasFiles = Array.isArray(m.files) && m.files.length;
              if (!hasImgs && !hasFiles) return m;
              return {
                ...m,
                ...(hasImgs ? {images: stripImages(m.images)} : {}),
                ...(hasFiles ? {files: stripFiles(m.files)} : {})
              };
            })
          : []
      }))
    : data.rooms;
  const payload = {
    ...data,
    rooms: roomsSafe,
    run: data.run ? {
      ...data.run,
      files: stripFiles(data.run.files),
      sharedFiles: stripFiles(data.run.sharedFiles),
      images: stripImages(data.run.images),
      sharedImages: stripImages(data.run.sharedImages)
    } : null
  };
  try { localStorage.setItem(key, JSON.stringify(payload)); }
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
  if (message?.channel === 'resonance:event' && message.event === 'scheduleTick') {
    checkSchedules();
    return;
  }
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
      reject(Error('連接器未回應。確認已安裝 v0.7.0 以上版本，並重新整理共鳴網站。'));
    }, timeoutMs);
    pending.set(id, {resolve, reject, timeout, action, ai: extra.ai, started: Date.now()});
    const targetUrl = extra.ai && isCustomAi(extra.ai) ? getOfficialUrl(extra.ai) : undefined;
    window.postMessage({
      channel: 'resonance:request', id, action, ...extra,
      ...(targetUrl ? {targetUrl} : {}),
      recoveryTabId: action === 'poll' ? data.run?.tabs?.[extra.ai] : undefined
    }, location.origin);
  });
}
async function refreshTabs(silent = true) {
  if (!connection) return;
  try {
    const res = await rpc('listTabs', {customAis}, 4000);
    if (res?.tabs) {
      const next = {};
      for (const ai of allProviders()) {
        next[ai] = Array.isArray(res.tabs[ai]) ? res.tabs[ai] : [];
      }
      availableTabs = next;
      render();
      if (!silent) {
        const count = Object.values(availableTabs).reduce((sum, list) => sum + list.length, 0);
        status('已更新分頁清單（偵測到 ' + count + ' 個 AI 分頁）');
      }
    }
  } catch (error) {
    if (!silent) status('無法讀取分頁清單（請確認外掛已重新載入至 v0.8.0）');
  }
}

function compareVersion(a, b) {
  const pa = String(a || '').split('.').map(n => parseInt(n, 10) || 0);
  const pb = String(b || '').split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

async function check() {
  $('connection').textContent = '正在檢查連接器…';
  try {
    const result = await rpc('hello', {}, 2500);
    connectorVersion = result.version || '';
    const validSemver = /^\d+\.\d+\.\d+/.test(connectorVersion);
    connection = validSemver && compareVersion(connectorVersion, '0.3.3') >= 0;
    if (connection && compareVersion(connectorVersion, '0.11.3') < 0) {
      $('connection').textContent = 'Edge 連接器 v' + connectorVersion + ' 已連線（建議更新至 v0.11.3 支援容器檔與點擊下載自動攔截）';
    } else {
      $('connection').textContent = connection ? 'Edge 連接器 v' + connectorVersion + ' 已連線' : '請更新 Edge 連接器至 v0.11.3';
    }
    if (connection) {
      refreshTabs(true);
      syncSchedulesToConnector();
    }
  } catch {
    connection = false;
    connectorVersion = '';
    $('connection').textContent = '連接器未連線（安全手動與官方 API 模式仍可直接使用）';
  }
}

function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
  return (n / (1024 * 1024)).toFixed(1) + ' MB';
}

function renderAttachments() {
  const box = $('attachments');
  if (!box) return;
  box.replaceChildren();
  const r = room();
  const selectedVault = getSelectedVaultFiles(r);
  const hasAny = selectedVault.length > 0 || draftUrls.length > 0 || draftImages.length > 0 || draftFiles.length > 0;
  box.hidden = !hasAny;
  if (!hasAny) return;
  for (const vf of selectedVault) {
    const chip = node('div', 'att-chip att-vault');
    const title = node('span', '', '☁ ' + vf.filename);
    title.title = '共鳴暫存站檔案（點擊複製 AI 直讀網址）\n' + vf.directUrl;
    title.onclick = () => copyText(vf.directUrl, '已複製暫存站直讀網址：' + vf.filename);
    const badge = node('small', '', 'v' + (vf.version || 1) + ' · ' + formatBytes(vf.sizeBytes));
    const remove = node('button', 'att-remove', '×');
    remove.type = 'button';
    remove.title = '從本討論室取消掛載（不會刪除雲端檔案）';
    remove.disabled = !!data.run;
    remove.onclick = () => {
      r.vaultFileIds = (r.vaultFileIds || []).filter(id => id !== vf.id);
      save();
      renderVaultPanel();
      renderAttachments();
    };
    chip.append(title, badge, remove);
    box.append(chip);
  }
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
  for (let i = 0; i < draftFiles.length; i++) {
    const f = draftFiles[i];
    const chip = node('div', 'att-chip');
    const title = node('span', '', '📄 ' + f.name);
    title.title = f.name + '（' + formatBytes(f.size) + '）';
    const badge = node('small', '', f.textContent ? formatBytes(f.size) + ' · 文字' : formatBytes(f.size));
    const remove = node('button', 'att-remove', '×');
    remove.type = 'button';
    remove.title = '移除檔案';
    remove.disabled = !!data.run;
    remove.onclick = () => { draftFiles.splice(i, 1); renderAttachments(); };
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

function renderApiInputs() {
  for (const ai of defaultParticipants) {
    const cfg = ensureApiConfig(ai);
    const keyEl = $('apiKey_' + ai);
    const modelEl = $('apiModel_' + ai);
    if (keyEl && keyEl.value !== cfg.apiKey) keyEl.value = cfg.apiKey;
    if (modelEl && modelEl.value !== cfg.model) modelEl.value = cfg.model;
    if (keyEl) keyEl.disabled = !!data.run;
    if (modelEl) modelEl.disabled = !!data.run;
  }
  const extraWrap = $('extraApiGroups');
  if (!extraWrap) return;
  const r = room();
  const extraAis = Object.keys(apiHints).filter(ai =>
    r.participants.includes(ai) || getAiMode(r, ai) === 'api' || (apiConfig[ai]?.apiKey || '').trim()
  );
  extraWrap.replaceChildren();
  for (const ai of extraAis) {
    const cfg = ensureApiConfig(ai);
    const hint = apiHints[ai];
    const group = node('div', 'api-group');
    group.append(node('strong', '', hint.label));
    const keyInput = node('input');
    keyInput.type = 'password';
    keyInput.autocomplete = 'off';
    keyInput.placeholder = hint.placeholder;
    keyInput.value = cfg.apiKey || '';
    keyInput.disabled = !!data.run;
    keyInput.onchange = () => {
      ensureApiConfig(ai).apiKey = keyInput.value.trim();
      saveApiConfig();
      status(ai + ' API Key 已儲存於本機');
    };
    const modelInput = node('input');
    modelInput.type = 'text';
    modelInput.placeholder = '模型，例如 ' + (defaultModels[ai] || '');
    modelInput.value = cfg.model || defaultModels[ai] || '';
    modelInput.disabled = !!data.run;
    modelInput.onchange = () => {
      ensureApiConfig(ai).model = modelInput.value.trim() || defaultModels[ai] || '';
      modelInput.value = ensureApiConfig(ai).model;
      saveApiConfig();
    };
    group.append(keyInput, modelInput);
    extraWrap.append(group);
  }
}

function splitTableRow(line) {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  const cells = [];
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\' && s[i + 1] === '|') {
      cur += '|';
      i++;
    } else if (s[i] === '|') {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += s[i];
    }
  }
  cells.push(cur.trim());
  return cells;
}

function parseTableAlignments(line) {
  const cells = splitTableRow(line);
  if (!cells.length) return null;
  const aligns = [];
  for (const c of cells) {
    if (!/^:?-{2,}:?$/.test(c.replace(/\s+/g, ''))) return null;
    const t = c.replace(/\s+/g, '');
    if (t.startsWith(':') && t.endsWith(':')) aligns.push('center');
    else if (t.endsWith(':')) aligns.push('right');
    else aligns.push('left');
  }
  return aligns;
}

function appendInlineMarkdown(parent, text) {
  const tokenRe = /!\[([^\]]*)\]\(([^)\s]+)\)|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|``([^`]+)``|`([^`\n]+)`|\*\*\*([^*\n]+)\*\*\*|\*\*([^*\n]+)\*\*|~~([^~\n]+)~~|\*([^*\n]+)\*|(https?:\/\/[^\s<>()]+[^\s<>().,;!?'"\]])/g;
  let lastIndex = 0;
  let match;
  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parent.append(document.createTextNode(text.slice(lastIndex, match.index)));
    }
    if (match[2] !== undefined) {
      // 圖片 ![alt](src)
      const alt = match[1] || '圖片';
      const src = match[2];
      if (/^(?:https?:\/\/|data:image\/)/i.test(src)) {
        const img = node('img', 'md-img');
        img.src = src;
        img.alt = alt;
        img.loading = 'lazy';
        if (/^https?:\/\//i.test(src)) {
          const link = node('a', 'md-img-link');
          link.href = src;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.append(img);
          parent.append(link);
        } else {
          parent.append(img);
        }
      } else {
        parent.append(document.createTextNode(match[0]));
      }
    } else if (match[4] !== undefined) {
      // 連結 [label](url)
      const a = node('a', 'md-link', match[3]);
      a.href = match[4];
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      parent.append(a);
    } else if (match[5] !== undefined || match[6] !== undefined) {
      // 行內程式碼
      parent.append(node('code', 'md-inline-code', (match[5] ?? match[6]).trim()));
    } else if (match[7] !== undefined) {
      const strong = node('strong');
      strong.append(node('em', '', match[7]));
      parent.append(strong);
    } else if (match[8] !== undefined) {
      parent.append(node('strong', '', match[8]));
    } else if (match[9] !== undefined) {
      parent.append(node('del', '', match[9]));
    } else if (match[10] !== undefined) {
      parent.append(node('em', '', match[10]));
    } else if (match[11] !== undefined) {
      const a = node('a', 'md-link', match[11]);
      a.href = match[11];
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      parent.append(a);
    }
    lastIndex = tokenRe.lastIndex;
  }
  if (lastIndex < text.length) {
    parent.append(document.createTextNode(text.slice(lastIndex)));
  }
}

function renderMarkdown(container, markdown) {
  const lines = (markdown || '').replace(/\r\n?/g, '\n').split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    // 1. 圍欄程式碼區塊（``` 或 ~~~~）
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})\s*([\w+#.-]*)\s*$/);
    if (fenceMatch) {
      const fence = fenceMatch[1];
      const lang = fenceMatch[2] || '';
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(fence[0].repeat(fence.length))) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      const codeText = codeLines.join('\n');
      const wrap = node('div', 'md-code-block');
      const bar = node('div', 'md-code-bar');
      bar.append(node('span', 'md-code-lang', lang || 'code'));
      const copyBtn = node('button', 'mini-btn', '複製程式碼');
      copyBtn.type = 'button';
      copyBtn.onclick = () => copyText(codeText, '已複製程式碼');
      bar.append(copyBtn);
      const pre = node('pre');
      pre.append(node('code', '', codeText));
      wrap.append(bar, pre);
      container.append(wrap);
      continue;
    }

    // 2. 標題（# ~ ######）
    const headingMatch = line.match(/^\s*(#{1,6})\s+(.+?)\s*#*$/);
    if (headingMatch) {
      const level = Math.min(6, Math.max(1, headingMatch[1].length));
      const h = node('h' + level, 'md-h md-h' + level);
      appendInlineMarkdown(h, headingMatch[2]);
      container.append(h);
      i++;
      continue;
    }

    // 3. 分隔線
    if (/^\s*(?:---+|\*\*\*+|___+)\s*$/.test(line)) {
      container.append(node('hr', 'md-hr'));
      i++;
      continue;
    }

    // 4. GFM 表格
    if (line.includes('|') && i + 1 < lines.length) {
      const aligns = parseTableAlignments(lines[i + 1]);
      if (aligns) {
        const headerCells = splitTableRow(line);
        const colCount = Math.max(headerCells.length, aligns.length);
        const tableWrap = node('div', 'md-table-wrap');
        const table = node('table', 'md-table');
        const thead = node('thead');
        const headRow = node('tr');
        for (let c = 0; c < colCount; c++) {
          const th = node('th');
          if (aligns[c]) th.style.textAlign = aligns[c];
          appendInlineMarkdown(th, headerCells[c] || '');
          headRow.append(th);
        }
        thead.append(headRow);
        table.append(thead);
        const tbody = node('tbody');
        i += 2;
        while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
          const rowCells = splitTableRow(lines[i]);
          const tr = node('tr');
          for (let c = 0; c < colCount; c++) {
            const td = node('td');
            if (aligns[c]) td.style.textAlign = aligns[c];
            appendInlineMarkdown(td, rowCells[c] || '');
            tr.append(td);
          }
          tbody.append(tr);
          i++;
        }
        table.append(tbody);
        tableWrap.append(table);
        container.append(tableWrap);
        continue;
      }
    }

    // 5. 引用區塊（>）
    if (/^\s*>\s?/.test(line)) {
      const quoteLines = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
        i++;
      }
      const bq = node('blockquote', 'md-quote');
      renderMarkdown(bq, quoteLines.join('\n'));
      container.append(bq);
      continue;
    }

    // 6. 清單（無序 - * + 或有序 1.）
    const listMatch = line.match(/^(\s*)(?:([-*+])|(\d+)\.)\s+(.*)$/);
    if (listMatch) {
      const isOrdered = Boolean(listMatch[3]);
      const listEl = node(isOrdered ? 'ol' : 'ul', 'md-list');
      if (isOrdered && Number(listMatch[3]) !== 1) listEl.start = Number(listMatch[3]);
      while (i < lines.length) {
        const cur = lines[i];
        const m = cur.match(/^(\s*)(?:([-*+])|(\d+)\.)\s+(.*)$/);
        if (!m || Boolean(m[3]) !== isOrdered) break;
        const indent = m[1].length;
        const li = node('li');
        if (indent >= 2) li.style.marginLeft = Math.min(4, Math.floor(indent / 2)) * 16 + 'px';
        let content = m[4];
        const checkMatch = content.match(/^\[( |x|X)\]\s+(.*)$/);
        if (checkMatch) {
          const box = node('span', 'md-check', checkMatch[1].toLowerCase() === 'x' ? '☑ ' : '☐ ');
          li.append(box);
          content = checkMatch[2];
        }
        appendInlineMarkdown(li, content);
        i++;
        // 合併同一清單項目的縮排續行
        while (i < lines.length && lines[i].trim() && /^\s{2,}/.test(lines[i]) &&
            !/^\s*(?:[-*+]|\d+\.)\s+/.test(lines[i]) && !/^\s*(`{3,}|~{3,})/.test(lines[i])) {
          li.append(node('br'));
          appendInlineMarkdown(li, lines[i].trim());
          i++;
        }
        listEl.append(li);
      }
      container.append(listEl);
      continue;
    }

    // 7. 一般段落（直到空行或下一個區塊語法）
    const paraLines = [];
    while (i < lines.length && lines[i].trim()) {
      const l = lines[i];
      if (paraLines.length > 0 && (
        /^\s*(`{3,}|~{3,})/.test(l) ||
        /^\s*#{1,6}\s+/.test(l) ||
        /^\s*(?:---+|\*\*\*+|___+)\s*$/.test(l) ||
        /^\s*>\s?/.test(l) ||
        /^\s*(?:[-*+]|\d+\.)\s+/.test(l) ||
        (l.includes('|') && i + 1 < lines.length && parseTableAlignments(lines[i + 1]))
      )) break;
      paraLines.push(l);
      i++;
    }
    const p = node('p', 'md-p');
    paraLines.forEach((pl, idx) => {
      if (idx > 0) p.append(node('br'));
      appendInlineMarkdown(p, pl);
    });
    container.append(p);
  }
}

function render() {
  const r = room(), run = data.run;
  r.order = normalizeOrder(r.order, r.participants);
  r.aiModes = normalizeAiModes(r.aiModes, r.mode);
  r.aiState = normalizeAiState(r.aiState);
  document.body.classList.toggle('light', data.theme === 'light');
  $('roomName').textContent = r.name;
  $('rooms').replaceChildren();
  const orderedRooms = sortedRooms();
  const hasPinned = orderedRooms.some(item => item.pinned);
  const hasUnpinned = orderedRooms.some(item => !item.pinned);
  let shownPinnedHeader = false;
  let shownRecentHeader = false;
  for (const item of orderedRooms) {
    if (hasPinned && hasUnpinned) {
      if (item.pinned && !shownPinnedHeader) {
        $('rooms').append(node('div', 'room-group-label', '📌 已釘選'));
        shownPinnedHeader = true;
      } else if (!item.pinned && !shownRecentHeader) {
        $('rooms').append(node('div', 'room-group-label', '最近討論'));
        shownRecentHeader = true;
      }
    }
    const row = node('div', 'room-row' + (item.id === r.id ? ' active' : '') + (item.pinned ? ' pinned' : ''));
    const button = node('button', 'room-btn' + (item.id === r.id ? ' active' : ''), item.name);
    button.type = 'button';
    button.title = item.name + '（右鍵可釘選、改名或刪除）';
    button.disabled = !!run;
    button.onclick = () => { closeRoomMenu(); data.active = item.id; save(); render(); };
    row.oncontextmenu = e => {
      e?.preventDefault?.();
      openRoomMenu(item, e?.clientX || 120, e?.clientY || 120);
    };
    row.append(button);
    if (schedules.some(s => s.enabled && s.roomId === item.id)) {
      const sm = node('span', 'room-sched-mark', '⏰');
      sm.title = '此討論室有啟用中的定時排程';
      row.append(sm);
    }
    if (item.pinned) row.append(node('span', 'room-pin-mark', '📌'));
    $('rooms').append(row);
  }
  function buildMessageArticle(message) {
    const sp = speakerStyles[message.ai] || {badge: (message.ai || '?').slice(0, 2), cls: 'ai-other'};
    const article = node('article', 'message ' + sp.cls + (message.ai === '你' ? ' user' : ''));

    // 左側凍結的頭像＋名字欄（像 Excel 凍結窗格，不蓋住正文；點擊可平滑捲回本則對話頂端）
    const pin = node('button', 'speaker-pin');
    pin.type = 'button';
    pin.title = '點擊跳回「' + message.ai + '」這則對話的頂端';
    const avatar = node('span', 'avatar', sp.badge);
    avatar.setAttribute?.('aria-hidden', 'true');
    const pinName = node('span', 'speaker-pin-name', message.ai);
    pin.append(avatar, pinName);
    if (message.round) pin.append(node('span', 'speaker-pin-round', '第 ' + message.round + ' 輪'));
    pin.onclick = () => {
      scrollToMessageTop(article);
    };

    const bubble = node('div', 'bubble');
    const meta = node('div', 'meta');
    const titleWrap = node('div', 'meta-title');
    titleWrap.append(node('strong', 'speaker-name', message.ai));
    const subParts = [];
    if (message.round) subParts.push('第 ' + message.round + ' 輪');
    if (message.source) subParts.push(message.source);
    if (subParts.length) titleWrap.append(node('span', 'speaker-sub', subParts.join(' · ')));
    const imgList = (message.images || []).filter(img => img && (img.dataUrl || img.thumbUrl));
    const aiFileList = message.ai !== '你'
      ? (message.files || []).filter(f => f && f.name)
      : [];
    const isAiImg = message.ai !== '你' && imgList.length > 0;
    const isAiFile = aiFileList.length > 0;
    const displayText = message.ai === '你'
      ? (message.text || '')
      : stripCapturedPrivateImageMarkdown(message.text, imgList);

    const actions = node('div', 'meta-actions');
    const copyBody = node('button', 'mini-btn', '複製內容');
    copyBody.type = 'button';
    copyBody.onclick = () => copyText(displayText || message.text, '已複製「' + message.ai + '」的內容');
    actions.append(copyBody);
    if (message.ai !== '你' && (displayText || message.text)) {
      const exportMd = node('button', 'mini-btn', '匯出 .md');
      exportMd.type = 'button';
      exportMd.title = '將這則 AI 回覆直接存成 Markdown 檔案下載';
      exportMd.onclick = () => {
        const safeAi = String(message.ai || 'ai').replace(/[\\/:*?"<>|\s]+/g, '-');
        const fname = safeAi + (message.round ? '-r' + message.round : '') + '.md';
        downloadFileData({name: fname, type: 'text/markdown;charset=utf-8', textContent: displayText || message.text});
      };
      actions.append(exportMd);
    }
    if (message.prompt) {
      const copyTurnPrompt = node('button', 'mini-btn', '複製提示詞');
      copyTurnPrompt.type = 'button';
      copyTurnPrompt.onclick = () => copyText(message.prompt, '已複製送給 ' + message.ai + ' 的提示詞');
      actions.append(copyTurnPrompt);
    }
    meta.append(titleWrap, actions);
    const body = node('div', message.ai === '你' ? 'body' : 'body md-body');

    // 若是 AI 產出檔案，置於該則回覆最上方方便下載、預覽與帶入下一輪交付
    if (isAiFile) {
      const fileGrid = node('div', 'gen-file-list');
      for (const f of aiFileList) {
        const card = node('div', 'gen-file-card');
        const info = node('div', 'gen-file-info');
        info.append(node('span', 'gen-file-icon', fileIconFor(f.name, f.type)));
        const txt = node('div', 'gen-file-text');
        const nameEl = node('span', 'gen-file-name', f.name);
        nameEl.title = f.name;
        const metaBits = [];
        if (f.size) metaBits.push(formatBytes(f.size));
        metaBits.push((f.fromAi || message.ai) + ' 產出');
        if (!f.dataUrl && !f.textContent) metaBits.push('重整後僅保留紀錄');
        txt.append(nameEl, node('span', 'gen-file-meta', metaBits.join(' · ')));
        info.append(txt);

        const fActs = node('div', 'gen-file-actions');
        if (f.textContent) {
          const prevBtn = node('button', 'mini-btn', '👁 預覽');
          prevBtn.type = 'button';
          prevBtn.onclick = () => openFileModal(f);
          fActs.append(prevBtn);
        }
        if (f.dataUrl || f.textContent || f.sourceUrl) {
          const dlBtn = node('button', 'mini-btn', '⬇ 下載');
          dlBtn.type = 'button';
          dlBtn.onclick = () => downloadFileData(f);
          fActs.append(dlBtn);
        }
        if (f.vaultUrl) {
          const copyVaultBtn = node('button', 'mini-btn', '📋 暫存網址');
          copyVaultBtn.type = 'button';
          copyVaultBtn.title = '此檔已存入共鳴暫存站，點擊複製 AI 直讀網址';
          copyVaultBtn.onclick = () => copyText(f.vaultUrl, '已複製暫存站直讀網址：' + f.name);
          fActs.append(copyVaultBtn);
        } else if (f.dataUrl || f.textContent) {
          const toVaultBtn = node('button', 'mini-btn', '☁ 存暫存站');
          toVaultBtn.type = 'button';
          toVaultBtn.title = '上傳至雲端暫存站並產生所有 AI 可直讀的共用網址';
          toVaultBtn.onclick = async () => {
            if (!String(vaultConfig.key || '').trim()) {
              if ($('vaultSettings')) $('vaultSettings').open = true;
              $('vaultKey')?.focus?.();
              return status('請先在右側「📦 雲端暫存站」填入寫入密鑰');
            }
            toVaultBtn.disabled = true;
            status('正在將「' + f.name + '」存進雲端暫存站…');
            const saved = await uploadDeliverableToVault(f, f.fromAi || message.ai, room());
            if (saved) {
              save();
              render();
              status('已存進暫存站（v' + saved.version + '）並自動勾選給所有 AI 共讀！');
            } else {
              toVaultBtn.disabled = false;
              status('存入暫存站失敗，請檢查網址與寫入密鑰');
            }
          };
          fActs.append(toVaultBtn);
        }
        if (f.dataUrl || f.textContent) {
          const reuseBtn = node('button', 'mini-btn', '📎 帶入下一輪');
          reuseBtn.type = 'button';
          reuseBtn.title = '將此檔案加入輸入區附件，方便交給下一場討論的所有 AI';
          reuseBtn.onclick = () => {
            const existingIdx = draftFiles.findIndex(x => x.name === f.name);
            if (existingIdx < 0 && draftFiles.length >= 4) return status('單次最多附加 4 個檔案');
            const dataUrl = f.dataUrl || textToUtf8DataUrl(f.textContent || '', f.type || 'text/plain');
            const item = {
              id: uuid(),
              name: f.name,
              type: f.type || 'application/octet-stream',
              size: f.size || (f.textContent ? new Blob([f.textContent]).size : 0),
              lastModified: Date.now(),
              attachedAt: Date.now(),
              dataUrl,
              textContent: f.textContent || ''
            };
            if (existingIdx >= 0) draftFiles[existingIdx] = item;
            else draftFiles.push(item);
            renderAttachments();
            status('已將「' + f.name + '」加入下一輪附加檔案');
          };
          fActs.append(reuseBtn);
        }
        card.append(info, fActs);
        fileGrid.append(card);
      }
      body.append(fileGrid);
    }

    // 若是 AI 生成圖片，優先直接顯示在該則回覆最上方，並使用輕量縮圖加速渲染（點圖燈箱與下載維持高畫質原檔）
    if (isAiImg) {
      const grid = node('div', 'gen-img-grid gen-img-top' + (imgList.length === 1 ? ' single' : ''));
      for (const img of imgList) {
        const fullSrc = img.dataUrl || img.thumbUrl;
        const previewSrc = img.thumbUrl || img.dataUrl;
        const card = node('div', 'gen-img-card');
        const preview = node('img', 'gen-img-preview');
        preview.src = previewSrc;
        preview.loading = 'lazy';
        preview.decoding = 'async';
        preview.alt = img.alt || img.name || (message.ai + ' 生成圖片');
        preview.onclick = () => openImageModal(fullSrc, img.name || (message.ai + '-image.webp'));
        const bar = node('div', 'gen-img-bar');
        const nameSpan = node('span', 'gen-img-name', img.alt || img.name || (message.ai + ' 生成圖'));
        const actWrap = node('div', 'gen-img-actions');
        const dlLink = node('a', 'mini-btn', '⬇ 下載');
        dlLink.href = fullSrc;
        dlLink.download = img.name || (message.ai + '-image.webp');
        const reuseBtn = node('button', 'mini-btn', '📎 帶入下一輪');
        reuseBtn.type = 'button';
        reuseBtn.onclick = () => {
          if (draftImages.length >= 4) return status('單次最多附加 4 張圖片');
          draftImages.push({
            name: img.name || (message.ai + '-image.webp'),
            type: img.type || 'image/webp',
            dataUrl: fullSrc,
            thumbUrl: previewSrc
          });
          renderAttachments();
          status('已將「' + (img.name || message.ai + ' 生成圖') + '」加入下一輪附圖');
        };
        actWrap.append(dlLink, reuseBtn);
        bar.append(nameSpan, actWrap);
        card.append(preview, bar);
        grid.append(card);
      }
      body.append(grid);
    }

    if (message.ai === '你') {
      body.textContent = displayText;
    } else {
      const isPlaceholderOnly = isAiImg && (!displayText || /^（已生成\s*\d+\s*張圖片）$/.test(displayText));
      if (!isPlaceholderOnly && displayText) {
        renderMarkdown(body, displayText);
      }
    }
    if ((Array.isArray(message.urls) && message.urls.length) ||
        (!isAiFile && Array.isArray(message.files) && message.files.length) ||
        (!isAiImg && imgList.length)) {
      const attWrap = node('div', 'msg-attachments');
      for (const u of message.urls || []) {
        const link = node('a', 'msg-link', '🌐 ' + (u.title || u.url) + (u.fetched ? '（已擷取）' : ''));
        link.href = u.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        attWrap.append(link);
      }
      if (!isAiFile) {
        for (const f of message.files || []) {
          const badge = node('span', 'msg-file', '📄 ' + f.name + (f.size ? '（' + formatBytes(f.size) + '）' : ''));
          attWrap.append(badge);
        }
      }
      if (!isAiImg && imgList.length) {
        for (const img of imgList) {
          const fullSrc = img.dataUrl || img.thumbUrl;
          const thumb = node('img', 'msg-thumb');
          thumb.src = img.thumbUrl || img.dataUrl;
          thumb.loading = 'lazy';
          thumb.decoding = 'async';
          thumb.alt = img.name || '附加圖片';
          thumb.style.cursor = 'zoom-in';
          thumb.onclick = () => openImageModal(fullSrc, img.name || '附加圖片');
          attWrap.append(thumb);
        }
      }
      body.append(attWrap);
    }
    bubble.append(meta, body);
    article.append(pin, bubble);
    return article;
  }

  // 僅在切換討論室或訊息實際變動時更新對話區，避免操作右側設定或背景同步時重建整頁 DOM 導致卡頓
  const curLastRef = r.messages.length ? r.messages[r.messages.length - 1] : null;
  const sameRoom = lastMsgRoomId === r.id;
  if (!sameRoom || r.messages.length < lastMsgCount || (r.messages.length === lastMsgCount && curLastRef !== lastMsgRef)) {
    $('messages').replaceChildren();
    if (!r.messages.length) {
      const empty = node('div', 'empty');
      empty.append(node('b', '', '共鳴'), node('p', '', '提出一個問題，或附上網站與圖片，讓多位 AI 依序交流觀點。'));
      $('messages').append(empty);
    } else {
      const nodes = r.messages.map(buildMessageArticle);
      $('messages').append(...nodes);
    }
    jumpMessagesToBottom();
  } else if (r.messages.length > lastMsgCount) {
    if (lastMsgCount === 0) $('messages').replaceChildren();
    const added = r.messages.slice(lastMsgCount).map(buildMessageArticle);
    $('messages').append(...added);
    jumpMessagesToBottom();
  }
  lastMsgRoomId = r.id;
  lastMsgCount = r.messages.length;
  lastMsgRef = curLastRef;
  scheduleScrollFabUpdate();
  $('participants').replaceChildren();
  const activeAis = r.order.filter(ai => r.participants.includes(ai));
  const inactiveAis = r.order.filter(ai => !r.participants.includes(ai));

  function buildActiveRow(ai) {
    const index = r.order.indexOf(ai);
    const activeRank = activeAis.indexOf(ai);
    const aiMode = getAiMode(r, ai);
    const isExpanded = expandedAiSettings.has(ai);
    const row = node('div', 'person');
    const top = node('div', 'person-top');
    const left = node('div', 'person-left');
    const handle = node('span', 'drag-handle', '⋮⋮');
    handle.title = '拖曳調整發言順序';
    const badge = node('span', 'order-badge', activeRank >= 0 ? String(activeRank + 1) : '—');
    const label = node('label');
    const checkbox = node('input');
    checkbox.type = 'checkbox';
    checkbox.checked = true;
    checkbox.disabled = !!run;
    checkbox.onchange = () => {
      const chosen = new Set(r.participants);
      chosen.delete(ai);
      expandedAiSettings.delete(ai);
      r.participants = r.order.filter(p => chosen.has(p));
      save();
      render();
    };
    label.append(checkbox, document.createTextNode(ai));
    left.append(handle, badge, label);

    const modeShort = {auto: '自動', manual: '手動', api: 'API'}[aiMode] || '自動';
    const pinnedMark = aiMode === 'auto' && r.aiState?.[ai]?.pinnedTabId ? '📌' : '';
    const modePill = node('span', 'person-mode-pill', pinnedMark + modeShort);
    modePill.title = '目前模式：' + modeShort + (pinnedMark ? '（已固定分頁）' : '');

    const rightBtns = node('div', 'person-actions');
    const open = node('button', 'secondary icon-btn', '↗');
    open.type = 'button';
    open.title = '開啟或切換至 ' + ai + ' 分頁';
    open.onclick = async () => {
      const curMode = getAiMode(r, ai);
      if (curMode === 'manual' || !connection) {
        const target = (r.reuseChats && r.aiState?.[ai]?.conversationUrl) || getOfficialUrl(ai);
        window.open?.(target, '_blank', 'noopener');
        status(ai + ' 網頁已開啟（安全手動模式，不注入腳本）');
        return;
      }
      try {
        const ws = run?.workspace || (r.reuseChats ? r.sessionId : 'login');
        const st = r.aiState?.[ai];
        const resumeUrl = r.reuseChats ? st?.conversationUrl : undefined;
        const pinnedTabId = st?.pinnedTabId || (r.reuseChats ? st?.lastTabId : undefined) || undefined;
        const result = await rpc('open', {ai, workspace: ws, resumeUrl, pinnedTabId});
        r.aiState = normalizeAiState(r.aiState);
        r.aiState[ai] = {...(r.aiState[ai] || {lastSyncedCount: 0, conversationUrl: '', lastBackground: '', pinnedTabId: null, pinnedTabTitle: '', lastTabId: null}), lastTabId: result.tabId};
        save();
        status(ai + (result.reused ? ' 已切回原分頁' : ' 已開啟，請確認登入'));
        if (run) { run.tabs[ai] = result.tabId; save(); }
        refreshTabs(true);
      } catch (e) { status(e.message); }
    };
    open.disabled = working;

    const gear = node('button', 'secondary icon-btn' + (isExpanded ? ' active' : ''), '⚙');
    gear.type = 'button';
    gear.title = isExpanded ? '隱藏 ' + ai + ' 的個別設定' : '展開 ' + ai + ' 的個別設定（模式、固定分頁）';
    gear.onclick = () => {
      if (expandedAiSettings.has(ai)) expandedAiSettings.delete(ai);
      else expandedAiSettings.add(ai);
      render();
    };

    rightBtns.append(modePill, open, gear);
    top.append(left, rightBtns);
    row.append(top);

    // 拖曳排序（支援依滑鼠上半／下半精準顯示插入線並調整順序）
    if (!run) {
      row.draggable = true;
      row.ondragstart = e => {
        if (e?.target?.closest?.('select, button, input')) {
          e.preventDefault?.();
          return;
        }
        draggingAi = ai;
        dragInsertAfter = false;
        row.classList.add('dragging');
        if (e?.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          try { e.dataTransfer.setData('text/plain', ai); } catch {}
        }
      };
      row.ondragover = e => {
        e.preventDefault();
        if (!draggingAi || draggingAi === ai) return;
        const rect = row.getBoundingClientRect?.();
        const after = rect ? (e.clientY - rect.top) > rect.height / 2 : false;
        dragInsertAfter = after;
        row.classList.toggle('drag-over-top', !after);
        row.classList.toggle('drag-over-bottom', after);
      };
      row.ondragleave = () => {
        row.classList.remove('drag-over-top');
        row.classList.remove('drag-over-bottom');
      };
      row.ondrop = e => {
        e.preventDefault();
        row.classList.remove('drag-over-top');
        row.classList.remove('drag-over-bottom');
        if (!draggingAi || draggingAi === ai) return;
        const from = r.order.indexOf(draggingAi);
        let to = r.order.indexOf(ai);
        if (dragInsertAfter && from < to) {
          // 往下移到目標下方，移除 from 後目標索引會減 1，直接用 to 即可落於目標之後
        } else if (dragInsertAfter && from > to) {
          to = Math.min(r.order.length - 1, to + 1);
        } else if (!dragInsertAfter && from < to) {
          to = Math.max(0, to - 1);
        }
        draggingAi = null;
        reorderParticipant(r, from, to);
      };
      row.ondragend = () => {
        draggingAi = null;
        row.classList.remove('dragging');
        row.classList.remove('drag-over-top');
        row.classList.remove('drag-over-bottom');
      };
    }

    // 個別 AI 設定抽屜（預設隱藏，點擊 ⚙ 展開）
    if (isExpanded) {
      const drawer = node('div', 'person-drawer');
      const modeSelect = node('select', 'person-mode');
      modeSelect.title = ai + ' 的運作模式';
      const modeOptions = [
        ['auto', isCustomAi(ai) ? '自動網頁（通用偵測）' : '自動網頁（擴充功能）'],
        ['manual', '安全手動（零腳本注入）']
      ];
      if (supportsOfficialApi(ai)) modeOptions.push(['api', '官方 API（使用金鑰）']);
      for (const [val, text] of modeOptions) {
        const opt = node('option', '', text);
        opt.value = val;
        modeSelect.append(opt);
      }
      modeSelect.value = (aiMode === 'api' && !supportsOfficialApi(ai)) ? 'auto' : aiMode;
      modeSelect.disabled = !!run;
      modeSelect.onchange = () => {
        r.aiModes[ai] = modeSelect.value;
        r.mode = computeAggregateMode(r);
        if (modeSelect.value === 'api' && !(ensureApiConfig(ai).apiKey || '').trim() && $('apiSettings')) {
          $('apiSettings').open = true;
        }
        save();
        render();
      };
      drawer.append(modeSelect);

      if (getAiMode(r, ai) === 'auto') {
        const tabRow = node('div', 'person-tab-row');
        const tabSelect = node('select', 'person-tab');
        tabSelect.title = '指定 ' + ai + ' 要固定使用的瀏覽器分頁';
        const autoOpt = node('option', '', '分頁：自動固定同對話分頁');
        autoOpt.value = '';
        tabSelect.append(autoOpt);
        const listForAi = availableTabs[ai] || [];
        const st = r.aiState?.[ai];
        const currentPinned = st?.pinnedTabId || null;
        let pinnedFound = false;
        for (const t of listForAi) {
          const opt = node('option', '', '📌 ' + t.title + ' (' + (t.path.length > 18 ? t.path.slice(0, 18) + '…' : t.path) + ')');
          opt.value = String(t.id);
          if (currentPinned && t.id === currentPinned) pinnedFound = true;
          tabSelect.append(opt);
        }
        if (currentPinned && !pinnedFound) {
          const missingOpt = node('option', '', '📌 ' + (st?.pinnedTabTitle || '原固定分頁') + '（已關閉）');
          missingOpt.value = String(currentPinned);
          tabSelect.append(missingOpt);
        }
        tabSelect.value = currentPinned ? String(currentPinned) : '';
        tabSelect.disabled = !!run;
        tabSelect.onchange = () => {
          r.aiState = normalizeAiState(r.aiState);
          const prev = r.aiState[ai] || {lastSyncedCount: 0, conversationUrl: '', lastBackground: '', pinnedTabId: null, pinnedTabTitle: '', lastTabId: null};
          if (!tabSelect.value) {
            r.aiState[ai] = {...prev, pinnedTabId: null, pinnedTabTitle: ''};
            status(ai + ' 已恢復為自動管理分頁');
          } else {
            const id = Number(tabSelect.value);
            const picked = (availableTabs[ai] || []).find(t => t.id === id);
            const convUrl = picked && picked.path && picked.path !== '/' && picked.path !== '/new' && picked.path !== '/app'
              ? picked.url
              : prev.conversationUrl;
            r.aiState[ai] = {
              ...prev,
              pinnedTabId: id,
              pinnedTabTitle: picked?.title || prev.pinnedTabTitle || ai,
              lastTabId: id,
              conversationUrl: convUrl
            };
            status(ai + ' 已固定使用分頁：' + (picked?.title || ('#' + id)));
          }
          save();
          render();
        };
        const refreshBtn = node('button', 'secondary tab-refresh-btn', '↻');
        refreshBtn.type = 'button';
        refreshBtn.title = '重新整理目前瀏覽器開啟的 AI 分頁清單';
        refreshBtn.disabled = !!run || !connection;
        refreshBtn.onclick = () => refreshTabs(false);
        tabRow.append(tabSelect, refreshBtn);
        drawer.append(tabRow);
      }

      const footerRow = node('div', 'person-drawer-row');
      footerRow.append(node('span', 'person-drawer-label', '順序微調'));
      const orderBtns = node('div', 'person-order-btns');
      const up = node('button', 'secondary', '↑ 上移');
      up.type = 'button';
      up.disabled = !!run || activeRank <= 0;
      up.onclick = () => {
        if (activeRank <= 0) return;
        reorderParticipant(r, index, r.order.indexOf(activeAis[activeRank - 1]));
      };
      const down = node('button', 'secondary', '↓ 下移');
      down.type = 'button';
      down.disabled = !!run || activeRank >= activeAis.length - 1;
      down.onclick = () => {
        if (activeRank >= activeAis.length - 1) return;
        reorderParticipant(r, index, r.order.indexOf(activeAis[activeRank + 1]));
      };
      orderBtns.append(up, down);
      if (isCustomAi(ai)) {
        const delBtn = node('button', 'secondary', '移除');
        delBtn.type = 'button';
        delBtn.disabled = !!run;
        delBtn.onclick = () => {
          customAis = customAis.filter(x => x.name !== ai);
          expandedAiSettings.delete(ai);
          saveCustomAis();
          for (const rm of data.rooms) {
            rm.participants = rm.participants.filter(p => p !== ai);
            rm.order = normalizeOrder(rm.order, rm.participants);
          }
          save();
          render();
          status('已移除自訂 AI「' + ai + '」');
        };
        orderBtns.append(delBtn);
      }
      footerRow.append(orderBtns);
      drawer.append(footerRow);
      row.append(drawer);
    }

    return row;
  }

  for (const ai of activeAis) {
    $('participants').append(buildActiveRow(ai));
  }

  if (inactiveAis.length) {
    const moreDetails = node('details', 'more-ais');
    moreDetails.open = moreAisOpen || activeAis.length === 0;
    moreDetails.ontoggle = () => { moreAisOpen = Boolean(moreDetails.open); };
    moreDetails.append(node('summary', '', '＋ 更多主流 AI（' + inactiveAis.length + ' 位可勾選）'));
    const listWrap = node('div', 'more-ai-list');
    for (const ai of inactiveAis) {
      const item = node('div', 'more-ai-item');
      const label = node('label');
      const cb = node('input');
      cb.type = 'checkbox';
      cb.checked = false;
      cb.disabled = !!run;
      cb.onchange = () => {
        if (!cb.checked) return;
        const chosen = new Set(r.participants);
        chosen.add(ai);
        r.participants = r.order.filter(p => chosen.has(p));
        save();
        render();
      };
      label.append(cb, document.createTextNode(ai));
      item.append(label);
      if (isCustomAi(ai)) {
        item.append(node('span', 'more-ai-tag', '自訂'));
        const delBtn = node('button', 'mini-btn', '×');
        delBtn.type = 'button';
        delBtn.title = '移除自訂 AI「' + ai + '」';
        delBtn.disabled = !!run;
        delBtn.onclick = () => {
          customAis = customAis.filter(x => x.name !== ai);
          saveCustomAis();
          for (const rm of data.rooms) {
            rm.participants = rm.participants.filter(p => p !== ai);
            rm.order = normalizeOrder(rm.order, rm.participants);
          }
          save();
          render();
          status('已移除自訂 AI「' + ai + '」');
        };
        item.append(delBtn);
      } else {
        const openBtn = node('button', 'mini-btn', '開啟 ↗');
        openBtn.type = 'button';
        openBtn.title = '開啟 ' + ai + ' 官方網頁';
        openBtn.onclick = () => window.open?.(getOfficialUrl(ai), '_blank', 'noopener');
        item.append(openBtn);
      }
      listWrap.append(item);
    }
    moreDetails.append(listWrap);
    $('participants').append(moreDetails);
  }

  if ($('orderHint')) {
    const seq = r.participants.length
      ? r.participants.join(' → ')
      : '尚未勾選 AI';
    $('orderHint').textContent = '目前順序：' + seq;
  }
  if ($('chatSessionHint')) {
    const boundAis = allProviders().filter(ai => r.aiState?.[ai]?.lastSyncedCount > 0);
    if (!r.reuseChats) {
      $('chatSessionHint').textContent = '目前為「每次開新對話」模式。';
    } else if (boundAis.length) {
      $('chatSessionHint').textContent = '已綁定沿用對話：' + boundAis.join('、') + '（後續只傳送新訊息）。';
    } else {
      $('chatSessionHint').textContent = '本討論室將為每位 AI 沿用同一個官方對話框。';
    }
  }
  for (const field of ['memory', 'decision', 'flow', 'rounds']) {
    $(field).value = r[field];
    $(field).disabled = !!run || field === 'decision' && r.locked;
  }
  $('mode').value = computeAggregateMode(r);
  $('mode').disabled = !!run;
  if ($('replyLength')) {
    $('replyLength').value = r.replyLength || 'standard';
    $('replyLength').disabled = !!run;
  }
  if ($('reuseChats')) {
    $('reuseChats').checked = r.reuseChats !== false;
    $('reuseChats').disabled = !!run;
  }
  if ($('resetChats')) {
    $('resetChats').disabled = !!run;
  }
  const roundsLocked = !!run || r.flow === 'independent';
  const curRounds = clampRounds(r.rounds);
  $('rounds').value = String(curRounds);
  $('rounds').disabled = roundsLocked;
  if ($('roundsDec')) $('roundsDec').disabled = roundsLocked || curRounds <= 1;
  if ($('roundsInc')) $('roundsInc').disabled = roundsLocked || curRounds >= MAX_ROUNDS;
  $('locked').checked = r.locked;
  $('locked').disabled = !!run;
  $('start').disabled = !!run;
  $('stop').disabled = !working;
  const currentMode = run?.current ? getAiMode(r, run.current.ai) : 'auto';
  $('resume').hidden = !run?.paused || currentMode === 'manual';
  $('finish').hidden = !run?.paused;
  $('newRoom').disabled = !!run;
  $('question').disabled = !!run;
  $('import').disabled = !!run;
  if ($('toggleUrlBar')) $('toggleUrlBar').disabled = !!run;
  if ($('imageInput')) {
    $('imageInput').disabled = !!run;
    $('imageInput').parentElement?.classList?.toggle('disabled', !!run);
  }
  if ($('fileInput')) {
    $('fileInput').disabled = !!run;
    $('fileInput').parentElement?.classList?.toggle('disabled', !!run);
  }
  $('roundLabel').textContent = run ? '回合 ' + (run.index + 1) + ' / ' + run.queue.length : '';
  $('flowHint').textContent = r.flow === 'independent' ? '同一問題，各自回答一次' : '依所選順序交流觀點';
  renderApiInputs();
  renderAttachments();
  renderVaultPanel();
  renderKnowledgePanel();
  renderSchedulePanel();
}

function buildPinnedKnowledgeText(budget = MAX_KNOWLEDGE_CHARS) {
  const blocks = [];
  let remaining = budget;
  const pushBlock = (header, body) => {
    const text = (body || '').trim();
    if (!text || remaining <= 200) return;
    const take = Math.min(MAX_SINGLE_KNOWLEDGE_CHARS, remaining);
    const excerpt = text.slice(0, take);
    remaining -= excerpt.length;
    blocks.push(header + '\n' + excerpt + (text.length > take ? '\n…（內容已截斷以控管長度）' : ''));
  };

  for (const u of knowledge.pinnedUrls || []) {
    if (!u || !u.enabled) continue;
    const label = u.title ? (u.title + ' — ' + u.url) : u.url;
    if (u.text && u.text.trim()) {
      pushBlock('【常駐參考網址：' + label + '】', u.text);
    } else if (remaining > 120) {
      blocks.push('【常駐參考網址】' + label);
      remaining -= label.length + 20;
    }
  }
  for (const s of knowledge.mcpServers || []) {
    if (!s || !s.enabled) continue;
    for (const res of s.resources || []) {
      if (!res || !res.enabled || !res.text) continue;
      pushBlock('【MCP 資源：' + (s.name || s.url) + ' / ' + (res.name || res.uri) + '】', res.text);
    }
  }
  for (const sn of knowledge.mcpSnippets || []) {
    if (!sn || !sn.enabled || !sn.text) continue;
    pushBlock('【MCP 工具結果：' + (sn.serverName || 'MCP') + ' · ' + (sn.toolName || 'tool') + '】', sn.text);
  }
  return blocks.length ? ('常駐知識庫與 MCP 資料（所有參與 AI 共享）：\n' + blocks.join('\n\n')) : '';
}

function countActiveKnowledgeItems() {
  let n = 0;
  for (const u of knowledge.pinnedUrls || []) if (u?.enabled) n++;
  for (const s of knowledge.mcpServers || []) {
    if (!s?.enabled) continue;
    for (const r of s.resources || []) if (r?.enabled) n++;
  }
  for (const sn of knowledge.mcpSnippets || []) if (sn?.enabled) n++;
  return n;
}

async function fetchPinnedUrlItem(item, silent = false) {
  if (!item || !item.url) return false;
  if (!connection) {
    if (!silent) status('請先連線 Edge 連接器，才能自動抓取常駐網址內容');
    return false;
  }
  item.fetching = true;
  item.error = '';
  renderKnowledgePanel();
  try {
    const res = await rpc('fetchUrl', {url: item.url}, 16000);
    if (!item.customTitle && res.title) item.title = res.title;
    item.text = (res.text || '').slice(0, 12000);
    item.fetchedAt = Date.now();
    item.error = '';
    saveKnowledge();
    if (!silent) status('已更新常駐網址「' + (item.title || item.url) + '」（' + item.text.length + ' 字）');
    return true;
  } catch (err) {
    item.error = err.message || '抓取失敗';
    saveKnowledge();
    if (!silent) status('常駐網址更新失敗：' + item.error);
    return false;
  } finally {
    item.fetching = false;
    renderKnowledgePanel();
  }
}

async function refreshStalePinnedKnowledge(forceAll = false) {
  if (!connection) return;
  const now = Date.now();
  const targets = (knowledge.pinnedUrls || []).filter(u =>
    u && u.enabled && (forceAll || !u.text || !u.fetchedAt || (now - u.fetchedAt) > PINNED_URL_TTL_MS)
  );
  if (!targets.length) return;
  status('正在同步 ' + targets.length + ' 筆常駐網址最新內容…');
  for (const item of targets) {
    await fetchPinnedUrlItem(item, true);
  }
}

async function discoverMcpServer(srv, silent = false) {
  if (!srv || !srv.url) return false;
  if (!connection) {
    if (!silent) status('請先連線 Edge 連接器 v0.9.0 以上版本，才能連線 Remote MCP');
    return false;
  }
  srv.busy = true;
  srv.lastError = '';
  renderKnowledgePanel();
  try {
    const token = mcpTokens[srv.id] || '';
    const res = await rpc('mcp', {op: 'discover', url: srv.url, token}, 30000);
    const prevByUri = new Map((srv.resources || []).map(r => [r.uri, r]));
    srv.serverInfo = res.serverInfo || srv.serverInfo || null;
    srv.resources = (res.resources || []).map(r => {
      const old = prevByUri.get(r.uri);
      return {
        uri: r.uri,
        name: r.name || r.uri,
        description: r.description || '',
        enabled: Boolean(old?.enabled),
        text: old?.text || '',
        fetchedAt: old?.fetchedAt || 0
      };
    });
    srv.tools = (res.tools || []).map(t => ({
      name: t.name,
      description: t.description || ''
    }));
    srv.lastSyncAt = Date.now();
    srv.lastError = '';
    saveKnowledge();
    if (!silent) {
      status('MCP「' + (srv.name || srv.url) + '」連線成功：找到 ' + srv.resources.length + ' 個資源、' + srv.tools.length + ' 個工具');
    }
    return true;
  } catch (err) {
    srv.lastError = err.message || '連線失敗';
    saveKnowledge();
    if (!silent) status('MCP 連線失敗：' + srv.lastError);
    return false;
  } finally {
    srv.busy = false;
    renderKnowledgePanel();
  }
}

async function readMcpResourceItem(srv, resItem, silent = false) {
  if (!srv || !resItem) return false;
  if (!connection) {
    if (!silent) status('請先連線 Edge 連接器，才能讀取 MCP 資源');
    return false;
  }
  resItem.fetching = true;
  renderKnowledgePanel();
  try {
    const token = mcpTokens[srv.id] || '';
    const out = await rpc('mcp', {op: 'readResource', url: srv.url, token, uri: resItem.uri}, 30000);
    resItem.text = (out.text || '').slice(0, 12000);
    resItem.fetchedAt = Date.now();
    saveKnowledge();
    if (!silent) status('已讀取 MCP 資源「' + (resItem.name || resItem.uri) + '」（' + resItem.text.length + ' 字）');
    return true;
  } catch (err) {
    if (!silent) status('讀取 MCP 資源失敗：' + err.message);
    return false;
  } finally {
    resItem.fetching = false;
    renderKnowledgePanel();
  }
}

async function callMcpToolItem(srv, toolName, rawArgs) {
  if (!srv || !toolName) return;
  if (!connection) return status('請先連線 Edge 連接器，才能執行 MCP 工具');
  let args = {};
  const trimmed = (rawArgs || '').trim();
  if (trimmed) {
    try {
      const parsed = JSON.parse(trimmed);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return status('工具參數必須為 JSON 物件格式，例如 {"query":"..."}');
      }
      args = parsed;
    } catch {
      return status('工具參數 JSON 格式不正確，請檢查括號與引號');
    }
  }
  srv.busy = true;
  renderKnowledgePanel();
  status('正在執行 MCP 工具：' + toolName + '…');
  try {
    const token = mcpTokens[srv.id] || '';
    const out = await rpc('mcp', {op: 'callTool', url: srv.url, token, name: toolName, arguments: args}, 35000);
    knowledge.mcpSnippets.unshift({
      id: uuid(),
      serverName: srv.name || srv.url,
      toolName,
      enabled: true,
      text: (out.text || '').slice(0, 12000),
      createdAt: Date.now()
    });
    knowledge.mcpSnippets = knowledge.mcpSnippets.slice(0, 20);
    saveKnowledge();
    status('已執行 MCP 工具「' + toolName + '」並加入常駐知識庫（' + (out.text || '').length + ' 字）');
  } catch (err) {
    status('MCP 工具執行失敗：' + err.message);
  } finally {
    srv.busy = false;
    renderKnowledgePanel();
  }
}

function renderKnowledgePanel() {
  const badge = $('knowledgeBadge');
  const activeCount = countActiveKnowledgeItems();
  if (badge) {
    badge.hidden = activeCount === 0;
    badge.textContent = '已啟用 ' + activeCount;
  }
  const urlList = $('pinnedUrlList');
  if (urlList) {
    urlList.replaceChildren();
    for (const item of knowledge.pinnedUrls || []) {
      const card = node('div', 'kb-card');
      const top = node('div', 'kb-card-top');
      const checkLabel = node('label', 'kb-card-check');
      const cb = node('input');
      cb.type = 'checkbox';
      cb.checked = item.enabled !== false;
      cb.disabled = !!data.run;
      cb.onchange = () => {
        item.enabled = cb.checked;
        saveKnowledge();
        renderKnowledgePanel();
        if (item.enabled && !item.text && connection) fetchPinnedUrlItem(item, false);
      };
      const titleSpan = node('span', '', item.title || item.url);
      titleSpan.title = item.url;
      checkLabel.append(cb, titleSpan);

      const acts = node('div', 'kb-card-actions');
      const refBtn = node('button', 'mini-btn', item.fetching ? '…' : '↻');
      refBtn.type = 'button';
      refBtn.title = '立即重新抓取最新內容';
      refBtn.disabled = !!data.run || item.fetching || !connection;
      refBtn.onclick = () => fetchPinnedUrlItem(item, false);
      const delBtn = node('button', 'mini-btn', '×');
      delBtn.type = 'button';
      delBtn.title = '移除此常駐網址';
      delBtn.disabled = !!data.run;
      delBtn.onclick = () => {
        knowledge.pinnedUrls = knowledge.pinnedUrls.filter(x => x.id !== item.id);
        saveKnowledge();
        renderKnowledgePanel();
        status('已移除常駐網址');
      };
      acts.append(refBtn, delBtn);
      top.append(checkLabel, acts);

      const metaText = item.fetching ? '正在抓取內容…'
        : item.error ? ('⚠ ' + item.error)
        : item.text ? ('已快取 ' + item.text.length + ' 字' + (item.fetchedAt ? ' · ' + formatClockTime(item.fetchedAt) : ''))
        : '尚未抓取（按 ↻ 或開始討論時自動抓）';
      const meta = node('div', 'kb-card-meta', metaText);
      meta.title = item.url;
      card.append(top, meta);
      urlList.append(card);
    }
  }

  const srvList = $('mcpServerList');
  if (srvList) {
    srvList.replaceChildren();
    for (const srv of knowledge.mcpServers || []) {
      const card = node('div', 'kb-card');
      const top = node('div', 'kb-card-top');
      const checkLabel = node('label', 'kb-card-check');
      const cb = node('input');
      cb.type = 'checkbox';
      cb.checked = srv.enabled !== false;
      cb.disabled = !!data.run;
      cb.onchange = () => {
        srv.enabled = cb.checked;
        saveKnowledge();
        renderKnowledgePanel();
      };
      const nameSpan = node('span', '', '🔌 ' + (srv.name || srv.url));
      nameSpan.title = srv.url;
      checkLabel.append(cb, nameSpan);

      const acts = node('div', 'kb-card-actions');
      const syncBtn = node('button', 'mini-btn', srv.busy ? '…' : '探索');
      syncBtn.type = 'button';
      syncBtn.title = '重新連線並探索此 MCP 的資源與工具';
      syncBtn.disabled = !!data.run || srv.busy || !connection;
      syncBtn.onclick = () => discoverMcpServer(srv, false);
      const delBtn = node('button', 'mini-btn', '×');
      delBtn.type = 'button';
      delBtn.title = '刪除此 MCP 伺服器';
      delBtn.disabled = !!data.run;
      delBtn.onclick = () => {
        knowledge.mcpServers = knowledge.mcpServers.filter(x => x.id !== srv.id);
        delete mcpTokens[srv.id];
        saveMcpTokens();
        saveKnowledge();
        renderKnowledgePanel();
        status('已移除 MCP 伺服器「' + (srv.name || srv.url) + '」');
      };
      acts.append(syncBtn, delBtn);
      top.append(checkLabel, acts);

      const infoText = srv.busy ? '正在連線 MCP…'
        : srv.lastError ? ('⚠ ' + srv.lastError)
        : srv.lastSyncAt ? ('資源 ' + (srv.resources?.length || 0) + ' · 工具 ' + (srv.tools?.length || 0) + ' · ' + formatClockTime(srv.lastSyncAt))
        : '尚未探索（按「探索」取得資源與工具）';
      const meta = node('div', 'kb-card-meta', infoText);
      meta.title = srv.url;
      card.append(top, meta);

      if (Array.isArray(srv.resources) && srv.resources.length) {
        card.append(node('div', 'kb-section-title', '常駐資源（勾選即自動注入所有 AI）'));
        const resWrap = node('div', 'kb-res-list');
        for (const rItem of srv.resources) {
          const row = node('div', 'kb-res-row');
          const rLabel = node('label');
          const rCb = node('input');
          rCb.type = 'checkbox';
          rCb.checked = Boolean(rItem.enabled);
          rCb.disabled = !!data.run || !srv.enabled;
          rCb.onchange = () => {
            rItem.enabled = rCb.checked;
            saveKnowledge();
            renderKnowledgePanel();
            if (rItem.enabled && !rItem.text && connection) readMcpResourceItem(srv, rItem, false);
          };
          const rText = node('span', '', (rItem.name || rItem.uri) + (rItem.text ? '（' + rItem.text.length + '字）' : ''));
          rText.title = (rItem.description ? rItem.description + '\n' : '') + rItem.uri;
          rLabel.append(rCb, rText);
          const rRef = node('button', 'mini-btn', rItem.fetching ? '…' : '↻');
          rRef.type = 'button';
          rRef.title = '重新讀取此 MCP 資源';
          rRef.disabled = !!data.run || rItem.fetching || !connection;
          rRef.onclick = () => readMcpResourceItem(srv, rItem, false);
          row.append(rLabel, rRef);
          resWrap.append(row);
        }
        card.append(resWrap);
      }

      if (Array.isArray(srv.tools) && srv.tools.length) {
        const toolBox = node('div', 'kb-tool-box');
        toolBox.append(node('div', 'kb-section-title', '呼叫工具並加入常駐資料'));
        const toolSelect = node('select');
        for (const t of srv.tools) {
          const opt = node('option', '', t.name);
          opt.value = t.name;
          toolSelect.append(opt);
        }
        const descEl = node('div', 'kb-tool-desc', srv.tools[0]?.description || '');
        toolSelect.onchange = () => {
          const picked = srv.tools.find(t => t.name === toolSelect.value);
          descEl.textContent = picked?.description || '';
        };
        const argsArea = node('textarea');
        argsArea.rows = 2;
        argsArea.placeholder = '選填 JSON 參數，例如 {"query": "關鍵字"}（無參數可留空）';
        argsArea.disabled = !!data.run || srv.busy;
        const runBtn = node('button', 'secondary', '▶ 執行工具並加入常駐');
        runBtn.type = 'button';
        runBtn.disabled = !!data.run || srv.busy || !connection;
        runBtn.onclick = () => callMcpToolItem(srv, toolSelect.value, argsArea.value);
        toolBox.append(toolSelect);
        if (srv.tools.some(t => t.description)) toolBox.append(descEl);
        toolBox.append(argsArea, runBtn);
        card.append(toolBox);
      }

      srvList.append(card);
    }
  }

  const snList = $('mcpToolResults');
  if (snList) {
    snList.replaceChildren();
    for (const sn of knowledge.mcpSnippets || []) {
      const card = node('div', 'kb-card');
      const top = node('div', 'kb-card-top');
      const label = node('label', 'kb-card-check');
      const cb = node('input');
      cb.type = 'checkbox';
      cb.checked = sn.enabled !== false;
      cb.disabled = !!data.run;
      cb.onchange = () => {
        sn.enabled = cb.checked;
        saveKnowledge();
        renderKnowledgePanel();
      };
      const nameSpan = node('span', '', '⚡ ' + (sn.toolName || 'MCP 結果'));
      nameSpan.title = (sn.serverName || '') + '\n' + (sn.text || '').slice(0, 300);
      label.append(cb, nameSpan);
      const delBtn = node('button', 'mini-btn', '×');
      delBtn.type = 'button';
      delBtn.title = '移除此工具結果';
      delBtn.disabled = !!data.run;
      delBtn.onclick = () => {
        knowledge.mcpSnippets = knowledge.mcpSnippets.filter(x => x.id !== sn.id);
        saveKnowledge();
        renderKnowledgePanel();
      };
      top.append(label, delBtn);
      card.append(top, node('div', 'kb-card-meta', (sn.serverName || 'MCP') + ' · ' + (sn.text?.length || 0) + ' 字 · ' + formatClockTime(sn.createdAt)));
      snList.append(card);
    }
  }
}

let lastSchedRoomSig = '';
let schedDateInited = false;
let editingScheduleId = null;
function syncSchedTypeFields() {
  const t = $('schedType')?.value || 'once';
  if ($('schedOnceWrap')) $('schedOnceWrap').hidden = t !== 'once';
  if ($('schedDailyWrap')) $('schedDailyWrap').hidden = t !== 'daily';
  if ($('schedIntervalWrap')) $('schedIntervalWrap').hidden = t !== 'interval';
}
function resetScheduleForm(keepRoom = true) {
  editingScheduleId = null;
  if ($('schedEditBanner')) {
    $('schedEditBanner').hidden = true;
    $('schedEditBanner').textContent = '';
  }
  if ($('addSchedule')) {
    $('addSchedule').textContent = '＋ 新增排程';
    $('addSchedule').className = 'secondary';
  }
  if ($('cancelEditSchedule')) $('cancelEditSchedule').hidden = true;
  if ($('schedPrompt')) $('schedPrompt').value = '';
  if (!keepRoom && $('schedRoom')) $('schedRoom').value = data.active;
  if ($('schedDateTime')) $('schedDateTime').value = formatDateTimeLocal(Date.now() + 10 * 60 * 1000);
}
function startEditSchedule(item) {
  if (!item) return;
  editingScheduleId = item.id;
  if ($('scheduleSettings')) $('scheduleSettings').open = true;
  if ($('schedRoom') && data.rooms.some(x => x.id === item.roomId)) {
    $('schedRoom').value = item.roomId;
  }
  if ($('schedType')) $('schedType').value = item.type || 'once';
  syncSchedTypeFields();
  if ($('schedDateTime')) {
    const dtTs = item.runAt && item.runAt > 0 ? item.runAt : (Date.now() + 10 * 60 * 1000);
    $('schedDateTime').value = formatDateTimeLocal(dtTs);
  }
  if ($('schedTime')) $('schedTime').value = item.dailyTime || '09:00';
  if ($('schedInterval')) $('schedInterval').value = String(item.intervalMinutes || 60);
  if ($('schedPrompt')) $('schedPrompt').value = item.prompt || '';
  const targetRoom = data.rooms.find(x => x.id === item.roomId);
  if ($('schedEditBanner')) {
    $('schedEditBanner').hidden = false;
    $('schedEditBanner').textContent = '✎ 正在編輯排程：' + (targetRoom ? targetRoom.name : '未知討論室') + '（' + describeScheduleRule(item) + '）';
  }
  if ($('addSchedule')) {
    $('addSchedule').textContent = '💾 儲存修改';
    $('addSchedule').className = 'primary';
  }
  if ($('cancelEditSchedule')) $('cancelEditSchedule').hidden = false;
  renderSchedulePanel();
  $('schedFormBox')?.scrollIntoView?.({behavior: 'smooth', block: 'nearest'});
  $('schedPrompt')?.focus?.();
}
function renderSchedulePanel() {
  const badge = $('scheduleBadge');
  const activeCount = schedules.filter(s => s.enabled).length;
  if (badge) {
    if (scheduleQueue.length > 0) {
      badge.hidden = false;
      badge.textContent = '排隊 ' + scheduleQueue.length;
    } else if (activeCount > 0) {
      badge.hidden = false;
      badge.textContent = activeCount + ' 個啟用';
    } else {
      badge.hidden = true;
    }
  }

  // 更新目標討論室下拉選單（僅在討論室清單變動時重建，避免打字或切換期間重置選擇）
  const roomSelect = $('schedRoom');
  if (roomSelect) {
    const roomsOrdered = sortedRooms();
    const sig = roomsOrdered.map(x => x.id + ':' + x.name).join('|');
    if (sig !== lastSchedRoomSig) {
      const prevVal = roomSelect.value;
      roomSelect.replaceChildren();
      for (const rm of roomsOrdered) {
        const opt = node('option', '', (rm.pinned ? '📌 ' : '') + rm.name);
        opt.value = rm.id;
        roomSelect.append(opt);
      }
      if (prevVal && roomsOrdered.some(x => x.id === prevVal)) roomSelect.value = prevVal;
      else roomSelect.value = data.active;
      lastSchedRoomSig = sig;
    } else if (!roomSelect.value && data.active) {
      roomSelect.value = data.active;
    }
  }

  // 預設單次執行時間為「現在 + 10 分鐘」
  const dtInput = $('schedDateTime');
  if (dtInput && !schedDateInited && !dtInput.value) {
    dtInput.value = formatDateTimeLocal(Date.now() + 10 * 60 * 1000);
    schedDateInited = true;
  }

  // 排隊中提示列
  const qBar = $('scheduleQueueBar');
  if (qBar) {
    if (scheduleQueue.length > 0) {
      qBar.hidden = false;
      qBar.replaceChildren();
      const firstRoom = data.rooms.find(x => x.id === scheduleQueue[0].roomId);
      const qText = node('span', '', '⏳ 排隊等待執行：' + scheduleQueue.length + ' 筆（下一筆：' + (firstRoom ? firstRoom.name : '未知討論室') + '）');
      const clearBtn = node('button', 'mini-btn', '清空排隊');
      clearBtn.type = 'button';
      clearBtn.onclick = () => {
        scheduleQueue = [];
        saveSchedules();
        renderSchedulePanel();
        status('已清空等待中的排程佇列');
      };
      qBar.append(qText, clearBtn);
    } else {
      qBar.hidden = true;
    }
  }

  const listEl = $('scheduleList');
  if (!listEl) return;
  listEl.replaceChildren();
  if (!schedules.length) {
    listEl.append(node('div', 'muted kb-mini', '尚無排程。新增後可跨討論室定時自動啟動討論。'));
    return;
  }
  const ordered = [...schedules].sort((a, b) => {
    if (Boolean(a.enabled) !== Boolean(b.enabled)) return a.enabled ? -1 : 1;
    const na = a.nextRunAt || Number.MAX_SAFE_INTEGER;
    const nb = b.nextRunAt || Number.MAX_SAFE_INTEGER;
    return na - nb;
  });
  for (const item of ordered) {
    const targetRoom = data.rooms.find(x => x.id === item.roomId);
    const roomLabel = targetRoom ? targetRoom.name : '（已刪除討論室）';
    const isEditing = editingScheduleId === item.id;
    const card = node('div', 'kb-card' + (isEditing ? ' editing' : ''));
    const top = node('div', 'kb-card-top');
    const checkLabel = node('label', 'kb-card-check');
    const cb = node('input');
    cb.type = 'checkbox';
    cb.checked = Boolean(item.enabled);
    cb.disabled = !targetRoom;
    cb.onchange = () => {
      item.enabled = cb.checked;
      if (item.enabled) {
        if (item.type === 'once' && (!item.runAt || item.runAt <= Date.now())) {
          item.runAt = Date.now() + 10 * 60 * 1000;
          status('單次排程原時間已過，已自動重設為 10 分鐘後（' + formatScheduleTime(item.runAt) + '）');
        }
        item.nextRunAt = computeNextRunAt(item, Date.now());
      } else {
        item.nextRunAt = 0;
      }
      saveSchedules();
      render();
    };
    const titleSpan = node('span', '', roomLabel);
    titleSpan.title = roomLabel;
    checkLabel.append(cb, titleSpan);

    const acts = node('div', 'kb-card-actions');
    const editBtn = node('button', 'mini-btn', isEditing ? '編輯中' : '✎');
    editBtn.type = 'button';
    editBtn.title = isEditing ? '點擊取消編輯' : '編輯此排程的時間、討論室或問題內容';
    editBtn.onclick = () => {
      if (editingScheduleId === item.id) {
        resetScheduleForm();
        renderSchedulePanel();
      } else {
        startEditSchedule(item);
      }
    };
    const runNowBtn = node('button', 'mini-btn', '▶');
    runNowBtn.type = 'button';
    runNowBtn.title = '立刻執行此排程（若目前忙碌則加入排隊）';
    runNowBtn.disabled = !targetRoom;
    runNowBtn.onclick = () => {
      enqueueScheduleJob(item, true);
      drainScheduleQueue();
    };
    const delBtn = node('button', 'mini-btn', '×');
    delBtn.type = 'button';
    delBtn.title = '刪除此排程';
    delBtn.onclick = () => {
      if (editingScheduleId === item.id) resetScheduleForm();
      schedules = schedules.filter(x => x.id !== item.id);
      scheduleQueue = scheduleQueue.filter(q => q.scheduleId !== item.id);
      saveSchedules();
      render();
      status('已刪除排程');
    };
    acts.append(editBtn, runNowBtn, delBtn);
    top.append(checkLabel, acts);

    const tags = node('div', 'sched-tags');
    tags.append(node('span', 'sched-pill', describeScheduleRule(item)));
    const nextLabel = item.enabled && item.nextRunAt
      ? ('下次：' + formatScheduleTime(item.nextRunAt))
      : (item.enabled ? '待排定' : '已停用');
    tags.append(node('span', 'kb-card-meta', nextLabel));

    const promptPreview = node('div', 'sched-card-prompt', item.prompt);
    promptPreview.title = item.prompt;
    card.append(top, tags, promptPreview);
    if (item.lastStatus || item.lastRunAt) {
      const footParts = [];
      if (item.lastRunAt) footParts.push('上次：' + formatScheduleTime(item.lastRunAt));
      if (item.lastStatus) footParts.push(item.lastStatus);
      card.append(node('div', 'kb-card-meta', footParts.join(' · ')));
    }
    listEl.append(card);
  }
}

function enqueueScheduleJob(item, manualTrigger = false) {
  if (!item) return;
  if (!scheduleQueue.some(q => q.scheduleId === item.id)) {
    scheduleQueue.push({
      id: uuid(),
      scheduleId: item.id,
      roomId: item.roomId,
      prompt: item.prompt,
      triggeredAt: Date.now(),
      manualTrigger
    });
  }
  item.lastStatus = data.run ? '已排隊，等待目前討論結束' : '準備啟動';
  saveSchedules();
  renderSchedulePanel();
}

function checkSchedules() {
  if (!schedules.length && !scheduleQueue.length) return;
  const now = Date.now();
  let changed = false;
  for (const item of schedules) {
    if (!item.enabled || !item.nextRunAt) continue;
    if (now >= item.nextRunAt) {
      if (item.type === 'once') {
        item.enabled = false;
        item.nextRunAt = 0;
      } else {
        item.nextRunAt = computeNextRunAt(item, now);
      }
      if (!scheduleQueue.some(q => q.scheduleId === item.id)) {
        scheduleQueue.push({
          id: uuid(),
          scheduleId: item.id,
          roomId: item.roomId,
          prompt: item.prompt,
          triggeredAt: now
        });
      }
      item.lastStatus = data.run ? '已到點，排隊等待中' : '已到點，準備啟動';
      changed = true;
    }
  }
  if (changed) {
    saveSchedules();
    render();
  }
  drainScheduleQueue();
}

function drainScheduleQueue() {
  if (working || data.run || !scheduleQueue.length) {
    if (scheduleQueue.length) renderSchedulePanel();
    return;
  }
  while (scheduleQueue.length > 0 && !working && !data.run) {
    const job = scheduleQueue.shift();
    const sched = schedules.find(x => x.id === job.scheduleId);
    const targetRoom = data.rooms.find(x => x.id === job.roomId);
    if (!targetRoom) {
      if (sched) sched.lastStatus = '略過：目標討論室已刪除';
      saveSchedules();
      continue;
    }
    const res = startRoomDiscussion(targetRoom, job.prompt, {fromSchedule: true});
    if (res.ok) {
      if (sched) {
        sched.lastRunAt = Date.now();
        sched.lastStatus = '已自動啟動';
      }
      saveSchedules();
      renderSchedulePanel();
      return;
    }
    if (sched) sched.lastStatus = '略過：' + (res.reason || '無法啟動');
    status('排程「' + targetRoom.name + '」已略過 · ' + (res.reason || '無法啟動'));
    saveSchedules();
  }
  renderSchedulePanel();
}

function backgroundText(r) {
  const parts = ['專案背景：' + (r.memory || '無') + '\n決策備註：' + (r.decision || '無')];
  const vaultBlock = buildVaultSharedBlock(r);
  if (vaultBlock) parts.push(vaultBlock);
  const kb = buildPinnedKnowledgeText();
  if (kb) parts.push(kb);
  return parts.join('\n\n');
}

function lengthGuidance(replyLength) {
  if (replyLength === 'concise') return '請精簡聚焦於核心判斷與分歧點，約 300 字內完成。';
  if (replyLength === 'detailed') return '請提出完整分析與理由。';
  return '請聚焦核心論點、分歧與理由，篇幅建議控制在 600 字內。';
}

function trimMessageText(text, maxChars = MAX_SINGLE_MSG_CHARS) {
  const s = (text || '').trim();
  if (s.length <= maxChars) return s;
  const head = Math.floor(maxChars * 0.62);
  const tail = Math.floor(maxChars * 0.34);
  return s.slice(0, head).trimEnd() + '\n…（已省略中間部分以控管長度）…\n' + s.slice(-tail).trimStart();
}

function stripInlineMarkdownForRelay(line) {
  return (line || '')
    // 圖片轉為簡短標記，避免超長圖片連結浪費預算或觸發編輯器異常
    .replace(/!\[([^\]]*)\]\([^)\s]+\)/g, (_, alt) => {
      const label = (alt || '').trim();
      return label && label !== '圖片' ? '[附圖：' + label + ']' : '[附圖]';
    })
    // 連結保留標題；短網址一併保留，過長追蹤網址僅留文字
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, label, url) => {
      const cleanLabel = label.trim();
      if (!cleanLabel || cleanLabel === url) return url;
      return url.length <= 90 ? cleanLabel + '（' + url + '）' : cleanLabel;
    })
    .replace(/``([^`]+)``/g, '$1')
    .replace(/`([^`\n]+)`/g, '$1')
    .replace(/\*\*\*([^*\n]+)\*\*\*/g, '$1')
    .replace(/\*\*([^*\n]+)\*\*/g, '$1')
    .replace(/~~([^~\n]+)~~/g, '$1')
    .replace(/(^|[\s(（「【])\*([^*\n]+)\*(?=[\s.,!?;:）)」】]|$)/g, '$1$2');
}

function markdownToPlainForRelay(markdown) {
  const lines = (markdown || '').replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      if (out.length && out[out.length - 1] !== '') out.push('');
      i++;
      continue;
    }

    // 1. 圍欄程式碼區塊：保留程式碼原文，外殼改純文字標記避免編輯器重解析
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})\s*([\w+#.-]*)\s*$/);
    if (fenceMatch) {
      const fence = fenceMatch[1];
      const lang = fenceMatch[2] || '';
      out.push(lang ? '【程式碼：' + lang + '】' : '【程式碼】');
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(fence[0].repeat(fence.length))) {
        out.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      out.push('【程式碼結束】');
      continue;
    }

    // 2. 分隔線略過
    if (/^\s*(?:---+|\*\*\*+|___+)\s*$/.test(line)) {
      if (out.length && out[out.length - 1] !== '') out.push('');
      i++;
      continue;
    }

    // 3. Markdown 表格：轉為易讀的「表頭：內容｜...」純文字列，不留 |---| 語法
    if (line.includes('|') && i + 1 < lines.length && parseTableAlignments(lines[i + 1])) {
      const headers = splitTableRow(line).map(c => stripInlineMarkdownForRelay(c).trim());
      i += 2;
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        const cells = splitTableRow(lines[i]).map(c => stripInlineMarkdownForRelay(c).trim());
        const pairs = [];
        const len = Math.max(headers.length, cells.length);
        for (let c = 0; c < len; c++) {
          const val = cells[c] || '';
          if (!val) continue;
          const h = headers[c] || '';
          pairs.push(h ? h + '：' + val : val);
        }
        if (pairs.length) out.push('・' + pairs.join('｜'));
        i++;
      }
      continue;
    }

    // 4. 標題：去掉 # 井號，保留文字
    const headingMatch = line.match(/^\s*#{1,6}\s+(.+?)\s*#*$/);
    if (headingMatch) {
      out.push('【' + stripInlineMarkdownForRelay(headingMatch[1]).trim() + '】');
      i++;
      continue;
    }

    // 5. 引用區塊：去掉 > 符號
    if (/^\s*>\s?/.test(line)) {
      out.push(stripInlineMarkdownForRelay(line.replace(/^\s*>\s?/, '')));
      i++;
      continue;
    }

    // 6. 清單：改用全形「・」或「1、」，避免觸發網頁版富文本編輯器自動轉清單而吃掉前綴
    const listMatch = line.match(/^(\s*)(?:([-*+])|(\d+)\.)\s+(.*)$/);
    if (listMatch) {
      const indent = listMatch[1].length >= 2 ? '　' : '';
      let content = listMatch[4];
      const checkMatch = content.match(/^\[( |x|X)\]\s+(.*)$/);
      if (checkMatch) {
        const mark = checkMatch[1].toLowerCase() === 'x' ? '☑ ' : '☐ ';
        out.push(indent + mark + stripInlineMarkdownForRelay(checkMatch[2]));
      } else if (listMatch[3]) {
        out.push(indent + listMatch[3] + '、' + stripInlineMarkdownForRelay(content));
      } else {
        out.push(indent + '・' + stripInlineMarkdownForRelay(content));
      }
      i++;
      continue;
    }

    // 7. 一般文字行
    out.push(stripInlineMarkdownForRelay(line));
    i++;
  }

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function formatMessagesWithinBudget(messages, budget = MAX_CONTEXT_CHARS, options = {}) {
  const plain = Boolean(options.plain);
  const formatted = messages.map(m => {
    const speaker = m.ai === '你' ? '使用者' : m.ai;
    const baseText = m.ai === '你' ? m.text : stripCapturedPrivateImageMarkdown(m.text, m.images);
    const raw = plain && m.ai !== '你' ? markdownToPlainForRelay(baseText) : baseText;
    return speaker + '：' + trimMessageText(raw || (Array.isArray(m.images) && m.images.length ? '（已生成 ' + m.images.length + ' 張圖片）' : ''));
  });
  const kept = [];
  let total = 0;
  for (let i = formatted.length - 1; i >= 0; i--) {
    const chunk = formatted[i];
    if (kept.length > 0 && total + chunk.length + 2 > budget) break;
    kept.unshift(chunk.slice(0, budget));
    total += chunk.length + 2;
  }
  return kept.join('\n\n');
}

function formatClockTime(ts) {
  if (!ts) return '';
  try {
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return '';
    return [d.getHours(), d.getMinutes(), d.getSeconds()].map(n => String(n).padStart(2, '0')).join(':');
  } catch { return ''; }
}

function buildFileFallbackText(files) {
  if (!Array.isArray(files) || !files.length) return '';
  let remaining = 38000;
  const blocks = [];
  for (const f of files) {
    if (!f?.textContent || remaining <= 200) continue;
    const take = Math.min(24000, remaining);
    const excerpt = f.textContent.slice(0, take);
    remaining -= excerpt.length;
    const stamp = formatClockTime(f.attachedAt || f.lastModified);
    blocks.push(
      '【最新附加檔案正文：' + f.name + (stamp ? ' · ' + stamp : '') + '】\n' +
      excerpt + (f.textContent.length > take ? '\n…（內容已截斷以控管長度）' : '')
    );
  }
  return blocks.join('\n\n');
}

function openImageModal(src, title = '圖片檢視') {
  const dlg = $('imgModal');
  if (!dlg || typeof dlg.showModal !== 'function') {
    window.open?.(src, '_blank', 'noopener');
    return;
  }
  $('imgModalTitle').textContent = title;
  $('imgModalPreview').src = src;
  const dl = $('imgModalDownload');
  dl.href = src;
  dl.download = title.includes('.') ? title : (title + '.webp');
  dlg.showModal();
}

function fileIconFor(name, type = '') {
  const n = String(name || '').toLowerCase();
  const t = String(type || '').toLowerCase();
  if (/\.(xlsx?|csv|tsv|ods)$/.test(n) || t.includes('spreadsheet') || t.includes('csv')) return '📊';
  if (/\.(zip|tar|gz|7z|rar)$/.test(n) || t.includes('zip')) return '📦';
  if (/\.pdf$/.test(n) || t.includes('pdf')) return '📕';
  if (/\.(docx?|rtf|odt|txt|md|markdown)$/.test(n)) return '📝';
  if (/\.(json|js|ts|py|html?|css|xml|yaml|yml|sql|sh)$/.test(n)) return '💻';
  return '📄';
}

function textToUtf8DataUrl(text, mime = 'text/plain;charset=utf-8') {
  const str = String(text || '');
  try {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 8192) {
      bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
    }
    return 'data:' + mime + ';base64,' + btoa(bin);
  } catch {
    return 'data:' + mime + ';charset=utf-8,' + encodeURIComponent(str);
  }
}

function downloadFileData(file) {
  if (!file) return;
  const filename = file.name || 'ai-file.txt';
  let href = '';
  let revokeUrl = '';
  if (file.dataUrl && /^data:/i.test(file.dataUrl)) {
    try {
      const {mimeType, base64} = parseDataUrlBrowser(file.dataUrl, file.type || 'application/octet-stream');
      const bin = atob(base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const blob = new Blob([bytes], {type: mimeType});
      revokeUrl = URL.createObjectURL(blob);
      href = revokeUrl;
    } catch {
      href = file.dataUrl;
    }
  } else if (typeof file.textContent === 'string' && file.textContent) {
    const blob = new Blob([file.textContent], {type: file.type || 'text/plain;charset=utf-8'});
    revokeUrl = URL.createObjectURL(blob);
    href = revokeUrl;
  } else if (file.sourceUrl) {
    window.open?.(file.sourceUrl, '_blank', 'noopener');
    return;
  } else {
    return status('此檔案原檔已於重整後清除，請於原 AI 分頁下載');
  }
  const a = node('a');
  a.href = href;
  a.download = filename;
  a.click();
  if (revokeUrl) setTimeout(() => URL.revokeObjectURL(revokeUrl), 2500);
  status('已開始下載：' + filename);
}

let activeModalFile = null;
function openFileModal(file) {
  if (!file) return;
  activeModalFile = file;
  const dlg = $('fileModal');
  if (!dlg || typeof dlg.showModal !== 'function') {
    downloadFileData(file);
    return;
  }
  if ($('fileModalTitle')) $('fileModalTitle').textContent = (file.name || '檔案預覽') + (file.size ? '（' + formatBytes(file.size) + '）' : '');
  if ($('fileModalBody')) $('fileModalBody').textContent = file.textContent || '（此檔案非純文字格式，請按右上角下載檢視）';
  dlg.showModal();
}

function extractInlineDeliverableFiles(text, fromAi) {
  const out = [];
  if (!text || typeof text !== 'string') return {files: out, cleanedText: text || ''};
  const re = /<<<FILE:([^>\r\n]{1,100})>>>\r?\n([\s\S]*?)\r?\n<<<END_FILE>>>/g;
  let cleaned = text;
  let m;
  while ((m = re.exec(text)) !== null && out.length < 4) {
    const name = m[1].trim().replace(/[\\/:*?"<>|\r\n]+/g, ' ').trim();
    const content = m[2];
    if (!name || !content.trim()) continue;
    const mime = /\.md$/i.test(name) ? 'text/markdown;charset=utf-8'
      : /\.json$/i.test(name) ? 'application/json;charset=utf-8'
      : /\.csv$/i.test(name) ? 'text/csv;charset=utf-8'
      : /\.html?$/i.test(name) ? 'text/html;charset=utf-8'
      : 'text/plain;charset=utf-8';
    const dataUrl = textToUtf8DataUrl(content, mime);
    out.push({
      id: uuid(),
      name,
      type: mime,
      size: typeof Blob === 'function' ? new Blob([content]).size : content.length,
      dataUrl,
      textContent: content.slice(0, 25000),
      fromAi
    });
  }
  if (out.length) {
    cleaned = text.replace(re, (_, rawName) => '（已封裝為可下載交付檔案：**' + rawName.trim() + '**）').trim();
  }
  return {files: out, cleanedText: cleaned};
}

function getPendingFilesForAi(run, ai) {
  if (!run) return [];
  if (Array.isArray(run.sharedFiles) && run.sharedFiles.length) {
    const sent = new Set(Array.isArray(run.sentFileIds?.[ai]) ? run.sentFileIds[ai] : []);
    // 優先傳遞此 AI 尚未收過的新檔案（包含使用者初始附檔與前一位 AI 剛產出的檔案，排除自己剛產出的）
    const pendingList = run.sharedFiles.filter(f =>
      f && (f.dataUrl || f.textContent) && f.fromAi !== ai && !sent.has(f.id)
    );
    return pendingList.slice(-4);
  }
  // 向下相容舊版 checkpoint
  const shouldAttach = Array.isArray(run.files) && run.files.length > 0 && !run.filesSent?.[ai];
  return shouldAttach ? run.files.filter(f => f?.dataUrl || f?.textContent).slice(0, 4) : [];
}

function markFilesSentToAi(run, ai, sentList) {
  if (!run || !Array.isArray(sentList) || !sentList.length) return;
  run.filesSent = run.filesSent || {};
  run.filesSent[ai] = true;
  run.sentFileIds = run.sentFileIds || {};
  const set = new Set(Array.isArray(run.sentFileIds[ai]) ? run.sentFileIds[ai] : []);
  for (const f of sentList) {
    if (f?.id) set.add(f.id);
  }
  run.sentFileIds[ai] = [...set];
}

function getPendingImagesForAi(run, ai) {
  if (!run) return [];
  if (Array.isArray(run.sharedImages) && run.sharedImages.length) {
    const sent = new Set(Array.isArray(run.sentImageIds?.[ai]) ? run.sentImageIds[ai] : []);
    // 優先傳遞最新生成且此 AI 還沒看過的圖片（排除它自己剛畫的），單次最多 4 張
    const pendingList = run.sharedImages.filter(img =>
      img && img.dataUrl && img.fromAi !== ai && !sent.has(img.id)
    );
    return pendingList.slice(-4);
  }
  // 向下相容舊版 checkpoint
  const shouldAttach = Array.isArray(run.images) && run.images.length > 0 && !run.imagesSent?.[ai];
  return shouldAttach ? run.images.filter(i => i?.dataUrl).slice(0, 4) : [];
}

function markImagesSentToAi(run, ai, sentList) {
  if (!run || !Array.isArray(sentList) || !sentList.length) return;
  run.imagesSent = run.imagesSent || {};
  run.imagesSent[ai] = true;
  run.sentImageIds = run.sentImageIds || {};
  const set = new Set(Array.isArray(run.sentImageIds[ai]) ? run.sentImageIds[ai] : []);
  for (const img of sentList) {
    if (img?.id) set.add(img.id);
  }
  run.sentImageIds[ai] = [...set];
}

function stripCapturedPrivateImageMarkdown(text, capturedImages) {
  if (!text) return '';
  const hasImages = Array.isArray(capturedImages) && capturedImages.length > 0;
  let cleaned = String(text)
    // 一律清除任何 base64 內嵌圖或 AI 私有圖片 Markdown（含跨行 alt），避免超長亂碼印在對話框
    .replace(/!\[[\s\S]*?\]\(\s*(?:data:image\/[^)\s]+|blob:[^)\s]+|https?:\/\/[^)\s]*(?:chatgpt\.com\/backend-api|oaiusercontent\.com|googleusercontent\.com|lh3\.google|claude\.ai\/api)[^)\s]*)\s*\)/gi, '')
    // 清除裸露的 data:image/...;base64,... 亂碼
    .replace(/data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=\s]{32,}/gi, '')
    // 清除因 alt 斷行殘留的裸私有圖片網址
    .replace(/https?:\/\/[^\s<>()]+(?:chatgpt\.com\/backend-api\/estuary|oaiusercontent\.com\/files)[^\s<>()]*/gi, '');
  if (hasImages) {
    cleaned = cleaned
      .replace(/^[ \t]*(?:已建立圖片|已生成圖片|Image created|Generated image)[ \t]*$/gmi, '');
  }
  return cleaned.replace(/\n{3,}/g, '\n\n').trim();
}

function formatAttachmentsBlock(urls, imageCount, files, includeFileText = true) {
  const sections = [];
  if (Array.isArray(urls) && urls.length) {
    let remaining = MAX_TOTAL_URL_CHARS;
    const items = urls.map((u, idx) => {
      const head = (idx + 1) + '. ' + (u.title ? u.title + ' — ' : '') + u.url;
      if (u.fetched && u.text && remaining > 200) {
        const take = Math.min(MAX_SINGLE_URL_CHARS, remaining);
        const excerpt = u.text.slice(0, take);
        remaining -= excerpt.length;
        return head + '\n【網頁摘錄】\n' + excerpt + (u.text.length > take ? '\n…（摘錄截斷）' : '');
      }
      return head + '\n（請參考上述網址內容）';
    });
    sections.push('參考網站：\n' + items.join('\n\n'));
  }
  if (Array.isArray(files) && files.length) {
    let remaining = 8000;
    const items = files.map((f, idx) => {
      const metaParts = [];
      if (f.size) metaParts.push(formatBytes(f.size));
      const stamp = formatClockTime(f.attachedAt || f.lastModified);
      if (stamp) metaParts.push('更新於 ' + stamp);
      const head = (idx + 1) + '. ' + f.name + (metaParts.length ? '（' + metaParts.join('，') + '）' : '');
      if (includeFileText && f.textContent && remaining > 200) {
        const take = Math.min(4000, remaining);
        const excerpt = f.textContent.slice(0, take);
        remaining -= excerpt.length;
        return head + '\n【最新檔案內容（若先前有同名舊檔請以此版為準）】\n' + excerpt + (f.textContent.length > take ? '\n…（內容已截斷以控管長度）' : '');
      }
      return head + '（本次最新上傳版本，若對話中先前有同名檔案請務必以此最新版為準）';
    });
    sections.push('附加檔案：\n' + items.join('\n\n'));
  }
  if (imageCount > 0) {
    sections.push('附加圖片：本次提問另附 ' + imageCount + ' 張圖片，請一併檢視圖片內容後回答。');
  }
  return sections.length ? '\n\n' + sections.join('\n\n') : '';
}

function promptFor(run, ai, round, options = {}) {
  const r = room();
  const bg = backgroundText(r);
  const guide = lengthGuidance(r.replyLength);
  const prevState = r.aiState?.[ai];
  const isContinued = Boolean(options.continued && prevState && prevState.lastSyncedCount > 0);
  const hasNewAttachmentForAi = !isContinued || (typeof run.userMsgIndex === 'number' && run.userMsgIndex >= prevState.lastSyncedCount);
  const includeFileText = options.includeFileText !== false;
  const attachmentBlock = hasNewAttachmentForAi
    ? formatAttachmentsBlock(run.urls, Array.isArray(run.images) ? run.images.length : 0, run.files, includeFileText)
    : '';
  const relayAiImgs = Array.isArray(options.relayImages)
    ? options.relayImages.filter(i => i && i.fromAi && i.fromAi !== '你')
    : [];
  const relayImgNote = relayAiImgs.length
    ? '\n\n【AI 生成圖片接力】本次隨訊附上由 ' +
      [...new Set(relayAiImgs.map(i => i.fromAi))].join('、') +
      ' 剛生成的 ' + relayAiImgs.length + ' 張圖片，請直接檢視圖片並評論、延續或提出修正建議。'
    : '';
  const relayAiFiles = Array.isArray(options.relayFiles)
    ? options.relayFiles.filter(f => f && f.fromAi && f.fromAi !== '你')
    : [];
  let relayFileNote = '';
  if (relayAiFiles.length) {
    const makers = [...new Set(relayAiFiles.map(f => f.fromAi))].join('、');
    const namesStr = relayAiFiles.map(f => f.name).join('、');
    relayFileNote = '\n\n【AI 產出檔案接力】本次隨訊附上由 ' + makers +
      ' 剛產出的 ' + relayAiFiles.length + ' 個檔案（' + namesStr + '），請直接檢視檔案內容並延續處理或提出修正建議。';
    // 純文字雙重保障：凡通過校驗的 AI 產出純文字檔（.txt / .md / .rpy 等），除了傳送實體附件外，
    // 一併附上完整未截斷的純文字附錄（單檔上限 24,000 字），避免跨平台附件介面變動造成讀不到全文
    const inlineTextFiles = relayAiFiles.filter(rf =>
      rf && typeof rf.textContent === 'string' && rf.textContent.trim() &&
      !rf.textContent.includes('\u0000') &&
      (includeFileText || isTextLikeFile(rf))
    );
    if (inlineTextFiles.length) {
      let rem = 32000;
      const excerpts = [];
      for (const rf of inlineTextFiles) {
        if (rem <= 200) continue;
        const take = Math.min(24000, rem);
        const part = rf.textContent.slice(0, take);
        rem -= part.length;
        const sizeNote = rf.size ? (' · ' + formatBytes(rf.size)) : '';
        excerpts.push(
          '【AI 產出純文字檔附錄：' + rf.name + sizeNote + '】\n' +
          part + (rf.textContent.length > take ? '\n…（內容已截斷以控管長度）' : '')
        );
      }
      if (excerpts.length) relayFileNote += '\n\n' + excerpts.join('\n\n');
    }
  }
  const relayNotes = relayImgNote + relayFileNote;

  if (run.flow === 'independent') {
    if (isContinued) {
      const bgUpdate = prevState.lastBackground !== bg ? '\n\n【專案背景／決策備註更新】\n' + bg : '';
      return '接續我們的對話，請以繁體中文獨立回答以下新問題。' + guide +
        '\n\n新問題：' + run.question + attachmentBlock + relayNotes + bgUpdate;
    }
    return '請以繁體中文獨立回答以下問題。' + guide + '\n\n問題：' + run.question + attachmentBlock + relayNotes + '\n\n' + bg;
  }

  const plainRelay = Boolean(options.plainRelay);
  if (isContinued) {
    const newMsgs = r.messages.slice(prevState.lastSyncedCount).filter(m => m.ai !== ai);
    const deltaBlock = formatMessagesWithinBudget(newMsgs, MAX_CONTEXT_CHARS, {plain: plainRelay});
    const bgUpdate = prevState.lastBackground !== bg ? '\n\n【專案背景／決策備註已更新】\n' + bg : '';
    return '接續我們在《共鳴》的同一個討論，目前進入第 ' + round + ' 輪回應。' +
      '你原本的記憶仍保留在上方對話中，以下只提供你上次發言後的新進展。請以繁體中文回應並修正或補充你的判斷。' + guide +
      attachmentBlock + relayNotes + bgUpdate +
      '\n\n自你上次發言後的新進展：\n' + (deltaBlock || ('使用者：' + run.question));
  }

  const priorMsgs = [...run.history, ...r.messages.slice(run.initialCount).filter(m => m.ai !== '你')];
  const context = formatMessagesWithinBudget(priorMsgs, MAX_CONTEXT_CHARS, {plain: plainRelay});
  return '你是《共鳴》的平等討論參與者 ' + ai + '。請以繁體中文提出判斷，回應已有觀點與理由。' + guide +
    ' 目前為第 ' + round + ' 輪，最終決策由使用者做出。\n\n問題：' +
    run.question + attachmentBlock + relayNotes + '\n\n' + bg + '\n\n討論紀錄：\n' + (context || '尚無其他意見');
}

function buildApiHistory(r, ai, run) {
  if (!r.reuseChats) return [];
  // 取出此討論室在目前新提問前（或這位 AI 過去的問答）做成精簡 user/assistant 交替紀錄
  const relevant = r.messages.slice(0, run.initialCount).slice(-10);
  const out = [];
  let total = 0;
  for (const m of relevant) {
    const role = m.ai === ai ? 'assistant' : 'user';
    const content = role === 'assistant'
      ? trimMessageText(m.text, 1600)
      : (m.ai === '你' ? '使用者：' : m.ai + '：') + trimMessageText(m.text, 1600);
    if (total + content.length > 8000) continue;
    if (out.length && out[out.length - 1].role === role) {
      out[out.length - 1].content += '\n\n' + content;
    } else {
      out.push({role, content});
    }
    total += content.length;
  }
  while (out.length && out[0].role !== 'user') out.shift();
  return out;
}

function parseDataUrlBrowser(dataUrl, fallbackMime = 'image/png') {
  const comma = (dataUrl || '').indexOf(',');
  const meta = dataUrl.slice(0, comma);
  const match = meta.match(/data:([^;]+);base64/i);
  return {mimeType: match ? match[1] : fallbackMime, base64: dataUrl.slice(comma + 1)};
}

async function callOfficialApiDirect(payload) {
  const {ai, apiKey, model, prompt, systemPrompt, apiMessages, images, files} = payload;
  const history = Array.isArray(apiMessages) ? apiMessages : [];
  const imgs = Array.isArray(images) ? images : [];
  const pdfFiles = (Array.isArray(files) ? files : []).filter(f => f?.dataUrl && (f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '')));

  if (ai === 'ChatGPT') {
    const messages = [];
    if (systemPrompt) messages.push({role: 'system', content: systemPrompt});
    for (const h of history) messages.push({role: h.role === 'assistant' ? 'assistant' : 'user', content: h.content});
    if (imgs.length || pdfFiles.length) {
      const content = [{type: 'text', text: prompt}];
      for (const f of pdfFiles) content.push({type: 'file', file: {filename: f.name, file_data: f.dataUrl}});
      for (const i of imgs) content.push({type: 'image_url', image_url: {url: i.dataUrl}});
      messages.push({role: 'user', content});
    } else {
      messages.push({role: 'user', content: prompt});
    }
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey},
      body: JSON.stringify({model, messages})
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw Error('OpenAI API 錯誤（' + res.status + '）：' + (json?.error?.message || res.statusText));
    const text = (json?.choices?.[0]?.message?.content || '').trim();
    if (!text) throw Error('OpenAI API 回傳內容為空');
    return {state: 'complete', text, model};
  }

  if (ai === 'Claude') {
    const messages = history.map(h => ({role: h.role === 'assistant' ? 'assistant' : 'user', content: h.content}));
    if (imgs.length || pdfFiles.length) {
      const content = [];
      for (const f of pdfFiles) {
        const {base64} = parseDataUrlBrowser(f.dataUrl, 'application/pdf');
        content.push({type: 'document', source: {type: 'base64', media_type: 'application/pdf', data: base64}});
      }
      for (const i of imgs) {
        const {mimeType, base64} = parseDataUrlBrowser(i.dataUrl, i.type);
        content.push({type: 'image', source: {type: 'base64', media_type: mimeType, data: base64}});
      }
      content.push({type: 'text', text: prompt});
      messages.push({role: 'user', content});
    } else {
      messages.push({role: 'user', content: prompt});
    }
    const body = {model, max_tokens: 4096, messages};
    if (systemPrompt) body.system = systemPrompt;
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify(body)
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw Error('Claude API 錯誤（' + res.status + '）：' + (json?.error?.message || res.statusText));
    const text = (json?.content || []).filter(b => b?.type === 'text').map(b => b.text).join('\n').trim();
    if (!text) throw Error('Claude API 回傳內容為空');
    return {state: 'complete', text, model};
  }

  if (ai === 'Gemini' || ai === 'AI Studio') {
    const contents = history.map(h => ({role: h.role === 'assistant' ? 'model' : 'user', parts: [{text: h.content}]}));
    const parts = [];
    for (const f of pdfFiles) {
      const {base64} = parseDataUrlBrowser(f.dataUrl, 'application/pdf');
      parts.push({inline_data: {mime_type: 'application/pdf', data: base64}});
    }
    for (const i of imgs) {
      const {mimeType, base64} = parseDataUrlBrowser(i.dataUrl, i.type);
      parts.push({inline_data: {mime_type: mimeType, data: base64}});
    }
    parts.push({text: prompt});
    contents.push({role: 'user', parts});
    const body = {contents};
    if (systemPrompt) body.system_instruction = {parts: [{text: systemPrompt}]};
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', 'x-goog-api-key': apiKey},
      body: JSON.stringify(body)
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw Error('Gemini API 錯誤（' + res.status + '）：' + (json?.error?.message || res.statusText));
    const candParts = json?.candidates?.[0]?.content?.parts || [];
    const apiImages = [];
    for (const p of candParts) {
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
    const text = candParts.map(p => p?.text || '').filter(Boolean).join('\n').trim() ||
      (apiImages.length ? '（已生成 ' + apiImages.length + ' 張圖片）' : '');
    if (!text && !apiImages.length) throw Error('Gemini API 回傳內容為空');
    return apiImages.length ? {state: 'complete', text, images: apiImages.slice(0, 4), model} : {state: 'complete', text, model};
  }
  throw Error('不支援的 AI 平台');
}

async function runOfficialApiTurn(r, run, turn) {
  const cfg = apiConfig[turn.ai] || {};
  const apiKey = (cfg.apiKey || '').trim();
  const model = (cfg.model || defaultModels[turn.ai]).trim();
  if (!apiKey) {
    if ($('apiSettings')) $('apiSettings').open = true;
    throw Error('尚未填入 ' + turn.ai + ' 的官方 API Key，請於右側「官方 API 設定」輸入');
  }
  const systemPrompt = '你是《共鳴》的平等討論參與者 ' + turn.ai + '。' + lengthGuidance(r.replyLength) +
    '\n' + backgroundText(r);
  const apiMessages = buildApiHistory(r, turn.ai, run);
  const pendingImages = getPendingImagesForAi(run, turn.ai);
  const pendingFiles = getPendingFilesForAi(run, turn.ai);
  // API 回合使用乾淨正文（不加 〔共鳴回合 UUID〕），並自動附上文字檔內容、AI 產出檔案與最新 AI 生成圖
  const prompt = turn.prompt || promptFor(run, turn.ai, turn.round, {continued: false, includeFileText: true, relayImages: pendingImages, relayFiles: pendingFiles});
  const images = pendingImages.map(({name, type, dataUrl}) => ({name, type, dataUrl}));
  const files = pendingFiles.filter(f => f.dataUrl).map(({name, type, dataUrl}) => ({name, type, dataUrl}));
  const payload = {ai: turn.ai, apiKey, model, prompt, systemPrompt, apiMessages, images, files};

  status('正在透過官方 API 呼叫 ' + turn.ai + '（' + model + '）' + (images.length ? '（附 ' + images.length + ' 張圖）' : '') + '…');
  let result;
  if (connection && /^0\.[5-9]|^[1-9]/.test(connectorVersion || '')) {
    result = await rpc('apiChat', payload, 125000);
  } else {
    result = await callOfficialApiDirect(payload);
  }
  if (pendingImages.length) markImagesSentToAi(run, turn.ai, pendingImages);
  if (pendingFiles.length) markFilesSentToAi(run, turn.ai, pendingFiles);
  return result;
}

function buildDraftPrompt() {
  if (data.run?.current?.prompt) return data.run.current.prompt;
  const r = room();
  const q = $('question').value.trim();
  const questionText = q || (draftUrls.length || draftImages.length || draftFiles.length ? '請檢視附上的網站、檔案或圖片內容，提出你的分析與觀點。' : '');
  if (!questionText) return '';
  const targetAi = r.participants[0] || r.order[0] || 'AI';
  const continued = Boolean(r.reuseChats && r.aiState?.[targetAi]?.lastSyncedCount > 0);
  const previewRun = {
    question: questionText,
    flow: r.flow,
    history: r.messages.slice(-8),
    initialCount: r.messages.length,
    userMsgIndex: r.messages.length,
    urls: draftUrls,
    images: draftImages,
    files: draftFiles
  };
  return promptFor(previewRun, targetAi, 1, {continued, plainRelay: getAiMode(r, targetAi) !== 'api'});
}

function showManual(message) {
  const run = data.run, turn = run?.current;
  if (!turn) return;
  $('manual').hidden = false;
  $('manualTitle').textContent = turn.ai + ' · ' + (turn.mode === 'manual' ? '安全手動模式' : '手動接管');
  $('manualHint').textContent = message;
  $('promptPreview').value = turn.prompt || '';
}
function collect(text, source, conversationUrl = '', rawImages = [], rawFiles = []) {
  const r = room(), run = data.run, turn = run.current;
  const capturedImages = Array.isArray(rawImages)
    ? rawImages
        .filter(img => img && (img.dataUrl || img.thumbUrl))
        .slice(0, 4)
        .map((img, idx) => ({
          id: img.id || uuid(),
          name: img.name || (turn.ai.toLowerCase() + '-image-' + (idx + 1) + '.webp'),
          type: img.type || 'image/webp',
          dataUrl: img.dataUrl || img.thumbUrl,
          thumbUrl: img.thumbUrl || img.dataUrl,
          alt: img.alt || (turn.ai + ' 生成圖片 ' + (idx + 1)),
          fromAi: turn.ai
        }))
    : [];
  const inlineParsed = extractInlineDeliverableFiles(text, turn.ai);
  const combinedRawFiles = [
    ...(Array.isArray(rawFiles) ? rawFiles : []),
    ...inlineParsed.files
  ];
  const seenFileNames = new Set();
  const capturedFiles = [];
  for (let idx = 0; idx < combinedRawFiles.length && capturedFiles.length < 4; idx++) {
    const f = combinedRawFiles[idx];
    if (!f || (!f.dataUrl && !f.textContent && !f.sourceUrl)) continue;
    const fname = String(f.name || (turn.ai.toLowerCase() + '-file-' + (idx + 1) + '.txt')).slice(0, 110);
    if (seenFileNames.has(fname)) continue;
    seenFileNames.add(fname);
    const dataUrl = f.dataUrl || (f.textContent ? textToUtf8DataUrl(f.textContent, f.type || 'text/plain;charset=utf-8') : '');
    capturedFiles.push({
      id: f.id || uuid(),
      name: fname,
      type: f.type || 'application/octet-stream',
      size: Number(f.size) || (f.textContent ? f.textContent.length : 0),
      lastModified: Number(f.lastModified) || Date.now(),
      attachedAt: Date.now(),
      dataUrl,
      textContent: typeof f.textContent === 'string' ? f.textContent.slice(0, 40000) : '',
      sourceUrl: f.sourceUrl || '',
      fromAi: turn.ai
    });
  }
  const baseText = inlineParsed.cleanedText;
  const cleanedText = stripCapturedPrivateImageMarkdown(baseText, capturedImages) ||
    (capturedFiles.length
      ? ('（已產出 ' + capturedFiles.length + ' 個檔案：' + capturedFiles.map(f => f.name).join('、') + '）')
      : (capturedImages.length ? '（已生成 ' + capturedImages.length + ' 張圖片）' : baseText));
  if (!r.messages.some(m => m.job === turn.job)) {
    const msg = {
      ai: turn.ai, round: turn.round, text: cleanedText, source, job: turn.job, prompt: turn.prompt
    };
    if (capturedImages.length) msg.images = capturedImages;
    if (capturedFiles.length) msg.files = capturedFiles;
    r.messages.push(msg);
    touchRoom(r);
  }
  // 將本次 AI 生成的圖片放入本場討論共享圖池，讓後續接話的其他 AI 都能自動看到圖片！
  if (capturedImages.length) {
    run.sharedImages = Array.isArray(run.sharedImages) ? run.sharedImages : [];
    for (const img of capturedImages) {
      if (!run.sharedImages.some(x => x.id === img.id)) {
        run.sharedImages.push(img);
      }
    }
    markImagesSentToAi(run, turn.ai, capturedImages);
  }
  // 將本次 AI 產出的檔案放入本場討論共享檔案池，讓後續接話的其他 AI 自動收到檔案接力交付！
  if (capturedFiles.length) {
    run.sharedFiles = Array.isArray(run.sharedFiles) ? run.sharedFiles : [];
    for (const f of capturedFiles) {
      if (!run.sharedFiles.some(x => x.id === f.id)) {
        run.sharedFiles.push(f);
      }
    }
    markFilesSentToAi(run, turn.ai, capturedFiles);
  }
  r.aiState = normalizeAiState(r.aiState);
  const prev = r.aiState[turn.ai] || {lastSyncedCount: 0, conversationUrl: '', lastBackground: ''};
  r.aiState[turn.ai] = {
    lastSyncedCount: r.messages.length,
    conversationUrl: conversationUrl || prev.conversationUrl || '',
    lastBackground: backgroundText(r),
    pinnedTabId: prev.pinnedTabId || null,
    pinnedTabTitle: prev.pinnedTabTitle || '',
    lastTabId: run.tabs?.[turn.ai] || prev.lastTabId || null
  };
  run.index++;
  run.current = null;
  manualFiles = [];
  if ($('manualFileHint')) $('manualFileHint').textContent = '';
  save();
  $('reply').value = '';
  $('manual').hidden = true;
  render();
  return capturedFiles;
}
async function syncCapturedFilesToVault(files, fromAi, targetRoom) {
  if (!Array.isArray(files) || !files.length) return;
  if (!vaultConfig.autoUpload || !String(vaultConfig.key || '').trim() || typeof fetch !== 'function') return;
  let uploaded = 0;
  for (const f of files) {
    if (f.vaultId) continue;
    status('正在將 ' + fromAi + ' 產出的「' + f.name + '」同步存進共鳴暫存站…');
    const saved = await uploadDeliverableToVault(f, fromAi, targetRoom);
    if (saved) uploaded++;
  }
  if (uploaded > 0) {
    save();
    render();
    status('已將 ' + uploaded + ' 個 AI 產出檔案存入共鳴暫存站，後續 AI 將直接讀取共用網址！');
  }
}
async function processRun() {
  if (working || !data.run) return;
  const r = room(), run = data.run, token = ++execution;
  run.paused = false;
  working = true;
  const active = () => data.run === run && execution === token && !run.paused;
  render();
  try {
    while (active() && run.index < run.queue.length) {
      if (!run.current) {
        const turn = run.queue[run.index];
        const job = uuid();
        const turnMode = getAiMode(r, turn.ai);
        const prevState = r.aiState?.[turn.ai];
        const defaultContinued = Boolean(r.reuseChats && prevState && prevState.lastSyncedCount > 0);
        let initialPrompt = '';
        if (turnMode === 'manual') {
          // 安全手動模式：不附 〔共鳴回合 UUID〕，轉傳紀錄轉乾淨純文字方便貼入官方網頁
          initialPrompt = promptFor(run, turn.ai, turn.round, {continued: defaultContinued, includeFileText: true, plainRelay: true});
        } else if (turnMode === 'api') {
          initialPrompt = promptFor(run, turn.ai, turn.round, {continued: false, includeFileText: true, plainRelay: false});
        }
        run.current = {...turn, job, mode: turnMode, stage: 'new', prompt: initialPrompt};
        save();
      }
      const turn = run.current;
      const turnMode = turn.mode || getAiMode(r, turn.ai);

      // 1. 安全手動模式：零腳本注入，直接交給使用者複製貼上與貼回
      if (turnMode === 'manual') {
        if (!turn.prompt) {
          const prevState = r.aiState?.[turn.ai];
          turn.prompt = promptFor(run, turn.ai, turn.round, {continued: Boolean(r.reuseChats && prevState?.lastSyncedCount > 0), includeFileText: true, plainRelay: true});
          save();
        }
        run.paused = true;
        const binaryFiles = (run.files || []).filter(f => !f.textContent).map(f => f.name);
        const fileNote = binaryFiles.length ? '（若有附非純文字檔：' + binaryFiles.join('、') + '，請順手拖進該官方分頁）' : '';
        showManual('【安全手動 · 零腳本注入】請按「複製提示詞」，親手貼到 ' + turn.ai + ' 官方分頁送出' + fileNote + '，再將完整回答貼回下方按「收錄回答並繼續」。');
        status('等待你手動完成 ' + turn.ai + ' 回合（零腳本注入）');
        if (connection) rpc('focusSelf', {}, 2500).catch(() => {});
        break;
      }

      // 2. 官方 API 模式：直接連線官方 API，零網頁自動化風險
      if (turnMode === 'api') {
        const result = await runOfficialApiTurn(r, run, turn);
        if (!active()) break;
        const hasApiImages = Array.isArray(result.images) && result.images.length > 0;
        if (!result.text?.trim() && !hasApiImages) throw Error(turn.ai + ' 官方 API 回傳內容為空');
        collect(result.text || '', '官方 API · ' + (result.model || defaultModels[turn.ai]), '', result.images || []);
        continue;
      }

      // 3. 自動網頁模式：透過 Edge 擴充功能沿用原對話分頁並增量傳遞
      if (turn.stage === 'new') {
        const prevState = r.aiState?.[turn.ai];
        const wantReuse = Boolean(r.reuseChats);
        const resumeUrl = wantReuse ? prevState?.conversationUrl : undefined;
        const pinnedTabId = prevState?.pinnedTabId || (wantReuse ? prevState?.lastTabId : undefined) || undefined;
        status('連接 ' + turn.ai + (pinnedTabId ? '（固定分頁）…' : resumeUrl ? '（沿用原對話框）…' : '，等待可輸入的聊天頁…'));
        const opened = await rpc('open', {
          ai: turn.ai,
          workspace: run.workspace,
          resumeUrl,
          pinnedTabId,
          resetTab: !wantReuse && !prevState?.pinnedTabId && !run.tabs[turn.ai]
        });
        if (!active()) break;
        run.tabs[turn.ai] = opened.tabId;
        r.aiState = normalizeAiState(r.aiState);
        const curAiState = r.aiState[turn.ai] || {lastSyncedCount: 0, conversationUrl: '', lastBackground: '', pinnedTabId: null, pinnedTabTitle: '', lastTabId: null};
        const clearInvalidPin = Boolean(opened.skippedNonChatPath && curAiState.pinnedTabId && curAiState.pinnedTabId !== opened.tabId);
        r.aiState[turn.ai] = {
          ...curAiState,
          ...(clearInvalidPin ? {pinnedTabId: null, pinnedTabTitle: ''} : {}),
          lastTabId: opened.tabId
        };
        if (opened.skippedNonChatPath) {
          status(turn.ai + '：原分頁為非聊天頁（' + opened.skippedNonChatPath + '），已自動改用聊天分頁…');
        }
        save();
        let ready = false;
        let probedPath = '';
        let nonChatHits = 0;
        for (let i = 0; i < 90 && active(); i++) {
          try {
            const probe = await rpc('probe', {ai: turn.ai, workspace: run.workspace});
            ready = probe.ready && !probe.busy;
            if (ready) {
              probedPath = probe.path || '';
              break;
            }
            if (probe.nonChatPage) {
              nonChatHits++;
              const badPath = probe.diagnostic?.path || '';
              status(turn.ai + '：目前分頁為唯讀／非聊天頁（' + badPath + '），請切回一般聊天頁');
              if (nonChatHits >= 3) {
                throw Error(turn.ai + ' 目前停留在唯讀／非聊天頁（' + badPath + '），沒有輸入框。請切回一般聊天頁，或到右側「討論設定」改回自動管理分頁');
              }
            } else {
              nonChatHits = 0;
              status(probe.ambiguous ? turn.ai + '：偵測到多個輸入框，已暫停填入' :
                probe.busy ? turn.ai + '：目前仍在生成回答' : turn.ai + '：尚未辨識到聊天輸入框');
            }
          } catch (error) {
            if (/唯讀／非聊天頁/.test(error.message)) throw error;
            status(turn.ai + '：' + error.message);
          }
          await sleep(1000);
        }
        if (!active()) break;
        if (!ready) throw Error(turn.ai + ' 尚未就緒，請登入並確認輸入框空白');

        const inExistingChat = Boolean(probedPath);
        const isContinued = Boolean(wantReuse && prevState && prevState.lastSyncedCount > 0 && inExistingChat);
        await ensureSelectedVaultTexts(r);
        const pendingImages = getPendingImagesForAi(run, turn.ai);
        // 若該檔案已同步至雲端暫存站並勾選共享，直接使用暫存站網址讀取，不再重複走瀏覽器實體檔案上傳！
        const selectedVaultIds = new Set(Array.isArray(r.vaultFileIds) ? r.vaultFileIds : []);
        const pendingFiles = getPendingFilesForAi(run, turn.ai).filter(f => !(f.vaultId && selectedVaultIds.has(f.vaultId)));
        const uploadableFiles = pendingFiles
          .map(f => ({
            ...f,
            dataUrl: f.dataUrl || (f.textContent ? textToUtf8DataUrl(f.textContent, f.type || 'text/plain;charset=utf-8') : '')
          }))
          .filter(f => f.dataUrl);
        if (!turn.prompt) {
          // 網頁版轉傳自動將先前 AI 回覆轉為乾淨純文字（共鳴畫面仍保留圖文並茂與表格），避免富文本編輯器轉譯落差
          turn.prompt = '〔共鳴回合 ' + turn.job + '〕\n' +
            promptFor(run, turn.ai, turn.round, {
              continued: isContinued,
              includeFileText: uploadableFiles.length === 0,
              plainRelay: true,
              relayImages: pendingImages,
              relayFiles: pendingFiles
            });
        }
        turn.stage = 'sending';
        save();
        const sendPayload = {ai: turn.ai, workspace: run.workspace, job: turn.job, prompt: turn.prompt};
        if (pendingImages.length) {
          sendPayload.images = pendingImages.map(({name, type, dataUrl}) => ({name, type, dataUrl}));
        }
        if (uploadableFiles.length) {
          sendPayload.files = uploadableFiles.map(({name, type, lastModified, dataUrl}) => ({name, type, lastModified, dataUrl}));
          // 已於 promptFor 內附錄展開的 AI 純文字檔不重複再放進 fileFallbackText
          const needFallbackFiles = uploadableFiles.filter(f => !(f.fromAi && f.fromAi !== '你' && f.textContent && isTextLikeFile(f)));
          const fallbackText = buildFileFallbackText(needFallbackFiles);
          if (fallbackText) sendPayload.fileFallbackText = fallbackText;
        }
        if (uploadableFiles.length || (sendPayload.images?.length)) {
          const parts = [];
          if (uploadableFiles.length) parts.push(uploadableFiles.length + ' 個檔案');
          if (sendPayload.images?.length) parts.push(sendPayload.images.length + ' 張圖片');
          status('正在將提示詞與 ' + parts.join('、') + ' 上傳給 ' + turn.ai + '…');
        } else if (isContinued) {
          status('正在將最新進展同步至 ' + turn.ai + ' 原對話框…');
        }
        const timeoutMs = uploadableFiles.length ? 90000 : sendPayload.images?.length ? 75000 : 65000;
        const result = await rpc('send', sendPayload, timeoutMs);
        if (!active()) break;
        if (pendingImages.length) markImagesSentToAi(run, turn.ai, pendingImages);
        if (pendingFiles.length) markFilesSentToAi(run, turn.ai, pendingFiles);
        turn.stage = result.state === 'sent' ? 'sent' : 'sending';
        const attachDiag = result.diagnostic?.attach;
        save();
        if (attachDiag && uploadableFiles.length) {
          if (attachDiag.uploaded) {
            status(turn.ai + ' 已附上 ' + uploadableFiles.length + ' 個檔案（' + attachDiag.method + '），等待回答…');
          } else if (attachDiag.usedTextFallback) {
            status(turn.ai + ' 未偵測到附檔預覽，已改將檔案正文併入提示詞送出，等待回答…');
          } else {
            status(turn.ai + ' 已交給連接器，等待回答…');
          }
        } else {
          status(turn.ai + ' 已交給連接器，等待回答…');
        }
      } else {
        status(turn.ai + ' 已交給連接器，等待回答…');
      }
      const deadline = Date.now() + 15 * 60 * 1000;
      while (active() && Date.now() < deadline) {
        const result = await rpc('poll', {ai: turn.ai, workspace: run.workspace, job: turn.job});
        if (!active()) break;
        status(turn.ai + ' · ' + ({
          generating: '正在生成回答／圖片', waiting: '等候回答與完成訊號',
          complete: '完整回答已讀回', sent: '已送出', prepared: '確認送出狀態'
        }[result.state] || '等待回答'));
        if (result.state === 'complete') {
          const returnedImages = Array.isArray(result.images) ? result.images : [];
          const returnedFiles = Array.isArray(result.files) ? result.files : [];
          if (!result.text?.trim() && !returnedImages.length && !returnedFiles.length) throw Error('讀回內容為空，請手動確認');
          const badges = [];
          if (returnedImages.length) badges.push(returnedImages.length + ' 張圖');
          if (returnedFiles.length) badges.push(returnedFiles.length + ' 個檔案');
          const debugList = Array.isArray(result.diagnostic?.fileCaptureDebug) ? result.diagnostic.fileCaptureDebug : [];
          const podExpired = !returnedFiles.length && debugList.some(d => /ace_pod_expired/i.test(String(d)));
          const mimeMismatch = !returnedFiles.length && debugList.some(d => /reject-file:|skip-dl-img:/i.test(String(d)));
          if (mimeMismatch) badges.push('⚠ 已攔截類型不符的錯誤檔案');
          else if (podExpired) badges.push('⚠ 檔案沙盒已過期未能抓回');
          const srcLabel = badges.length ? ('自動讀回 · ' + badges.join('、')) : '自動讀回';
          const collectedFiles = collect(result.text || '', srcLabel, result.conversationUrl || '', returnedImages, returnedFiles);
          if (collectedFiles?.length) {
            await syncCapturedFilesToVault(collectedFiles, turn.ai, r);
          }
          if (mimeMismatch) {
            status('⚠ 偵測到 ' + turn.ai + ' 下載內容與副檔名不符（例如圖片冒充文字檔），已自動攔截避免誤傳；可查看連線診斷細節');
          } else if (podExpired) {
            status('⚠ ' + turn.ai + ' 沙盒已過期（ace_pod_expired）無法下載檔案，建議讓它開新對話產檔或用 <<<FILE:檔名>>> 純文字輸出');
          }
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
      if (connection) {
        rpc('focusSelf', {}, 2500).catch(() => {});
        refreshTabs(true);
      }
      if (scheduleQueue.length > 0) setTimeout(drainScheduleQueue, 1200);
    }
  } catch (error) {
    if (active()) {
      run.paused = true;
      status('已暫停 · ' + error.message);
      showManual(error.message + '。下方連線診斷已記錄失敗步驟。');
      $('diagnostics').open = true;
      refreshDiagnostics();
      if (connection) rpc('focusSelf', {}, 2500).catch(() => {});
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

function isTextLikeFile(file) {
  if (!file) return false;
  if (file.type && (file.type.startsWith('text/') || /json|xml|javascript|csv|yaml|x-sh/.test(file.type))) return true;
  return /\.(?:txt|md|markdown|mdx|csv|tsv|json|xml|ya?ml|html?|css|scss|js|mjs|cjs|ts|tsx|jsx|vue|svelte|py|rpy|lua|java|kt|swift|c|cpp|h|hpp|cs|go|rs|rb|php|r|sql|sh|ps1|bat|log|ini|toml|env|srt|vtt|tex)$/i.test(file.name || '');
}

async function addAttachmentFiles(fileList) {
  const files = [...(fileList || [])].filter(Boolean);
  if (!files.length) return;
  const imgFiles = files.filter(f => f.type && f.type.startsWith('image/'));
  const otherFiles = files.filter(f => !f.type || !f.type.startsWith('image/'));
  if (imgFiles.length) await addImageFiles(imgFiles);
  for (const file of otherFiles) {
    const name = (file.name || ('file-' + (draftFiles.length + 1))).slice(0, 100);
    const existingIdx = draftFiles.findIndex(f => f.name === name);
    if (existingIdx < 0 && draftFiles.length >= 4) {
      status('單次最多附加 4 個檔案');
      break;
    }
    if (file.size > 10 * 1024 * 1024) {
      status('檔案「' + file.name + '」超過 10 MB 上限，已略過');
      continue;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      let textContent = '';
      if (isTextLikeFile(file) && file.size <= 2 * 1024 * 1024) {
        try { textContent = (await file.text()).slice(0, 25000); } catch {}
      }
      const item = {
        id: uuid(),
        name,
        type: file.type || 'application/octet-stream',
        size: file.size || 0,
        lastModified: file.lastModified || Date.now(),
        attachedAt: Date.now(),
        dataUrl,
        textContent
      };
      if (existingIdx >= 0) {
        draftFiles[existingIdx] = item;
        status('已更新附加檔案：' + name + '（' + formatBytes(file.size) + '）');
      } else {
        draftFiles.push(item);
        status('已附加檔案：' + name + '（' + formatBytes(file.size) + '）');
      }
    } catch (error) {
      status('檔案讀取失敗：' + error.message);
    }
  }
  renderAttachments();
}

function startRoomDiscussion(targetRoom, rawQuestion, options = {}) {
  const fromSchedule = Boolean(options.fromSchedule);
  const r = targetRoom || room();
  if (!r || data.run) return {ok: false, reason: '目前已有討論進行中'};
  let question = String(rawQuestion || '').trim();
  if (!fromSchedule && !question && (draftUrls.length || draftImages.length || draftFiles.length)) {
    question = '請檢視附上的網站、檔案或圖片內容，提出你的分析與觀點。';
  }
  if (!question) {
    if (!fromSchedule) status('請先輸入問題，或附上網站／檔案／圖片');
    return {ok: false, reason: '缺少問題內容'};
  }
  if (!r.participants.length) {
    if (!fromSchedule) status('請至少選一位 AI');
    return {ok: false, reason: '尚未選擇參與 AI'};
  }
  const needsExtension = r.participants.some(ai => getAiMode(r, ai) === 'auto');
  if (needsExtension && !connection) {
    if (!fromSchedule) {
      check();
      status('有 AI 設為「自動網頁」，請先安裝並連接 Edge 連接器（或改為安全手動／官方 API）');
    }
    return {ok: false, reason: 'Edge 連接器未連線'};
  }
  const missingKeyAi = r.participants.find(ai => getAiMode(r, ai) === 'api' && !(apiConfig[ai]?.apiKey || '').trim());
  if (missingKeyAi) {
    if (!fromSchedule) {
      if ($('apiSettings')) $('apiSettings').open = true;
      status('請先於右側「官方 API 設定」填入 ' + missingKeyAi + ' 的 API Key');
    }
    return {ok: false, reason: '缺少 ' + missingKeyAi + ' API Key'};
  }
  if (!fromSchedule && draftUrls.some(u => u.fetching)) {
    status('正在擷取網站內容，請稍候 1–2 秒再開始');
    return {ok: false, reason: '正在擷取網站內容'};
  }

  // 跨討論室排程自動切換至目標討論室
  if (fromSchedule && data.active !== r.id) {
    data.active = r.id;
  }

  const launchDiscussion = () => {
    const rounds = r.flow === 'independent' ? 1 : clampRounds(fromSchedule ? r.rounds : ($('rounds')?.value || r.rounds));
    if (r.flow !== 'independent') r.rounds = rounds;
    const queue = [];
    for (let round = 1; round <= rounds; round++) {
      for (const ai of r.participants) queue.push({ai, round});
    }
    if (r.flow === 'return' && r.participants.length > 1) queue.push({ai: r.participants[0], round: rounds + 1});
    const urlsSnapshot = fromSchedule ? [] : draftUrls.map(({url, title, text, fetched}) => ({url, title, text, fetched}));
    const imagesSnapshot = fromSchedule ? [] : draftImages.map(({name, type, dataUrl, thumbUrl}) => ({id: uuid(), name, type, dataUrl, thumbUrl, fromAi: '你'}));
    const filesSnapshot = fromSchedule ? [] : draftFiles.map(({id, name, type, size, lastModified, attachedAt, dataUrl, textContent}) => ({id: id || uuid(), name, type, size, lastModified, attachedAt, dataUrl, textContent, fromAi: '你'}));
    if (!r.sessionId) r.sessionId = uuid();
    const workspace = r.reuseChats ? r.sessionId : uuid();
    const userMsgIndex = r.messages.length;
    data.run = {
      roomId: r.id, workspace, question, flow: r.flow, mode: computeAggregateMode(r), queue, index: 0,
      initialCount: r.messages.length, userMsgIndex, history: r.messages.slice(-8), tabs: {}, current: null, paused: false,
      urls: urlsSnapshot, images: imagesSnapshot, sharedImages: imagesSnapshot.map(i => ({...i})),
      files: filesSnapshot, sharedFiles: filesSnapshot.map(f => ({...f})),
      imagesSent: {}, sentImageIds: {}, filesSent: {}, sentFileIds: {}, fromSchedule
    };
    r.messages.push({
      ai: '你', text: question,
      source: fromSchedule ? '⏰ 排程自動啟動' : undefined,
      urls: urlsSnapshot.map(({url, title, fetched}) => ({url, title, fetched})),
      files: filesSnapshot.map(({name, size, type}) => ({name, size, type})),
      images: imagesSnapshot.map(({name, thumbUrl}) => ({name, thumbUrl}))
    });
    if (r.name === '新討論室') r.name = question.slice(0, 28);
    touchRoom(r);
    if (!fromSchedule) {
      $('question').value = '';
      draftUrls = [];
      draftImages = [];
      draftFiles = [];
      if ($('urlBar')) $('urlBar').hidden = true;
    } else {
      status('⏰ 已自動切換至「' + r.name + '」啟動排程討論…');
    }
    try { save(); processRun(); } catch (e) { status(e.message); }
  };

  // 若有已啟用且尚未抓取／已過期的常駐網址，先自動同步最新內容再啟動討論；無需同步時維持零延遲同步啟動
  const nowTs = Date.now();
  const hasStalePinned = connection && (knowledge.pinnedUrls || []).some(u =>
    u && u.enabled && (!u.text || !u.fetchedAt || (nowTs - u.fetchedAt) > PINNED_URL_TTL_MS)
  );
  if (hasStalePinned) {
    refreshStalePinnedKnowledge(false).then(launchDiscussion);
  } else {
    launchDiscussion();
  }
  return {ok: true};
}

$('start').onclick = () => {
  startRoomDiscussion(room(), $('question').value.trim(), {fromSchedule: false});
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
  if (scheduleQueue.length > 0) setTimeout(drainScheduleQueue, 500);
};
$('accept').onclick = () => {
  const text = $('reply').value.trim();
  if (working || !data.run?.current || (!text && !manualFiles.length)) return;
  const label = data.run.current.mode === 'manual' ? '安全手動' : '手動貼回';
  const fullLabel = manualFiles.length ? (label + ' · 含 ' + manualFiles.length + ' 個檔案') : label;
  collect(text, fullLabel, '', [], manualFiles);
  processRun();
};
if ($('manualFileInput')) {
  $('manualFileInput').onchange = async () => {
    const picked = [...($('manualFileInput').files || [])].slice(0, 4);
    $('manualFileInput').value = '';
    if (!picked.length) return;
    const loaded = [];
    for (const file of picked) {
      if (file.size > 10 * 1024 * 1024) {
        status('檔案「' + file.name + '」超過 10 MB 上限，已略過');
        continue;
      }
      try {
        const dataUrl = await readFileAsDataUrl(file);
        let textContent = '';
        if (isTextLikeFile(file) && file.size <= 2 * 1024 * 1024) {
          try { textContent = (await file.text()).slice(0, 25000); } catch {}
        }
        loaded.push({
          id: uuid(),
          name: file.name,
          type: file.type || 'application/octet-stream',
          size: file.size || 0,
          lastModified: file.lastModified || Date.now(),
          dataUrl,
          textContent
        });
      } catch {}
    }
    manualFiles = [...manualFiles, ...loaded].slice(0, 4);
    if ($('manualFileHint')) {
      $('manualFileHint').textContent = manualFiles.length
        ? ('已補附 ' + manualFiles.length + ' 個檔案：' + manualFiles.map(f => f.name).join('、'))
        : '';
    }
  };
}
$('visit').onclick = async () => {
  const turn = data.run?.current;
  if (!turn) return;
  const r = room();
  if ((turn.mode || getAiMode(r, turn.ai)) === 'manual' || !connection) {
    const target = (r.reuseChats && r.aiState?.[turn.ai]?.conversationUrl) || getOfficialUrl(turn.ai);
    window.open?.(target, '_blank', 'noopener');
    return;
  }
  try { await rpc('focus', {ai: turn.ai, workspace: data.run.workspace}); }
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
if ($('fileInput')) {
  $('fileInput').onchange = async () => {
    await addAttachmentFiles($('fileInput').files);
    $('fileInput').value = '';
  };
}
if ($('question')?.addEventListener) {
  $('question').addEventListener('keydown', e => {
    const isEnter = e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter';
    if (!isEnter) return;
    // Shift+Enter 換行
    if (e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
    // 新注音組字中（有虛底線）：第 1 次 Enter 只確認文字落地，不送出；
    // 確認後再按第 2 次 Enter（已非組字狀態）才直接送出（且不用自建狀態旗標，避免卡死）
    if (e.isComposing || e.key === 'Process' || e.keyCode === 229) return;
    e.preventDefault();
    if (!data.run) $('start')?.onclick?.();
  });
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
      addAttachmentFiles(files);
    }
  });
}

for (const ai of defaultParticipants) {
  const keyEl = $('apiKey_' + ai);
  const modelEl = $('apiModel_' + ai);
  if (keyEl) {
    keyEl.onchange = () => { ensureApiConfig(ai).apiKey = keyEl.value.trim(); saveApiConfig(); status(ai + ' API Key 已儲存於本機'); };
  }
  if (modelEl) {
    modelEl.onchange = () => {
      ensureApiConfig(ai).model = modelEl.value.trim() || defaultModels[ai];
      modelEl.value = ensureApiConfig(ai).model;
      saveApiConfig();
    };
  }
}

function addCustomAiSite() {
  if (data.run) return;
  const nameEl = $('customAiName');
  const urlEl = $('customAiUrl');
  const name = (nameEl?.value || '').trim().slice(0, 40);
  let rawUrl = (urlEl?.value || '').trim();
  if (!name) return status('請先輸入自訂 AI 名稱');
  if (!rawUrl) return status('請先輸入該 AI 的聊天網址');
  if (name === '你' || allProviders().some(p => p.toLowerCase() === name.toLowerCase())) {
    return status('「' + name + '」已存在於清單中');
  }
  if (!/^https?:\/\//i.test(rawUrl)) rawUrl = 'https://' + rawUrl;
  let parsed;
  try { parsed = new URL(rawUrl); } catch { return status('網址格式不正確'); }
  const isLocal = parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
  if (parsed.protocol !== 'https:' && !isLocal) {
    return status('僅支援 https:// 網址（或本機 http://localhost）');
  }
  customAis.push({name, url: parsed.href});
  saveCustomAis();
  const r = room();
  r.order = normalizeOrder([...r.order, name], r.participants);
  if (!r.participants.includes(name)) r.participants.push(name);
  r.aiModes = normalizeAiModes(r.aiModes, r.mode);
  r.aiModes[name] = 'auto';
  if (nameEl) nameEl.value = '';
  if (urlEl) urlEl.value = '';
  if ($('customAiBox')) $('customAiBox').open = false;
  save();
  render();
  if (connection) refreshTabs(true);
  status('已新增「' + name + '」並加入本討論室（可選自動網頁或安全手動）');
}
if ($('addCustomAi')) $('addCustomAi').onclick = addCustomAiSite;
if ($('customAiUrl')?.addEventListener) {
  $('customAiUrl').addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); addCustomAiSite(); }
  });
}

$('check').onclick = check;
$('refreshDiagnostics').onclick = refreshDiagnostics;
if ($('copyDiagnostics')) {
  $('copyDiagnostics').onclick = async () => {
    if (connection) {
      try { await refreshDiagnostics(); } catch {}
    }
    const text = ($('diagnosticLog')?.textContent || '').trim();
    if (!text || text === '尚無執行紀錄') return status('目前尚無診斷紀錄可複製');
    await copyText(text, '診斷紀錄已複製');
  };
}
$('newRoom').onclick = () => {
  const r = fresh();
  data.rooms.unshift(r);
  data.active = r.id;
  draftUrls = [];
  draftImages = [];
  draftFiles = [];
  save();
  render();
};
$('theme').onclick = () => { data.theme = data.theme === 'light' ? 'dark' : 'light'; save(); render(); };
function buildAntigravityBrief(r) {
  if (!r) return '';
  const parts = [];
  parts.push('# 共鳴討論室交辦單：' + r.name);
  if (r.participants?.length) {
    parts.push('- 參與 AI：' + r.participants.join(' → '));
  }
  if ((r.memory || '').trim()) {
    parts.push('\n## 專案背景\n' + r.memory.trim());
  }
  if ((r.decision || '').trim()) {
    parts.push('\n## 已定案決策備註\n' + r.decision.trim());
  }
  const vaultBrief = buildVaultSharedBlock(r, 8000);
  if (vaultBrief) {
    parts.push('\n## 共鳴暫存站共享檔案\n' + vaultBrief);
  }
  const kbBrief = buildPinnedKnowledgeText(5000);
  if (kbBrief) {
    parts.push('\n## 常駐知識庫與 MCP 參考\n' + kbBrief);
  }
  const msgs = Array.isArray(r.messages) ? r.messages : [];
  if (msgs.length) {
    // 從最後一次使用者提問開始取（或最多取最後 8 則），確保包含最新一輪完整共識
    let startIdx = Math.max(0, msgs.length - 8);
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i].ai === '你') {
        startIdx = Math.max(0, Math.min(startIdx, i));
        break;
      }
    }
    const slice = msgs.slice(startIdx);
    const lines = slice.map(m => {
      const who = m.ai === '你' ? '使用者提問' : (m.ai + (m.round ? '（第 ' + m.round + ' 輪）' : ''));
      const clean = m.ai === '你' ? (m.text || '').trim() : stripCapturedPrivateImageMarkdown(m.text, m.images);
      const imgHint = Array.isArray(m.images) && m.images.length ? '\n（附圖 ' + m.images.length + ' 張）' : '';
      return '### ' + who + '\n' + trimMessageText(clean || '（無文字內容）', 2600) + imgHint;
    });
    parts.push('\n## 最新討論紀錄\n' + lines.join('\n\n'));
  }
  parts.push('\n---\n請依據以上在《共鳴》討論出的脈絡與共識，協助規劃並開始實作。');
  return parts.join('\n').trim();
}
if ($('copyForAntigravity')) {
  $('copyForAntigravity').onclick = () => {
    const r = room();
    if (!r.messages.length && !(r.memory || '').trim() && !(r.decision || '').trim()) {
      return status('這個討論室目前還沒有內容可以整理喔');
    }
    const brief = buildAntigravityBrief(r);
    copyText(brief, '已整理給 Antigravity 的實作交辦單（共 ' + brief.length + ' 字），直接貼上即可！');
  };
}
$('togglePanel').onclick = () => {
  if (innerWidth <= 900) $('panel').classList.toggle('open');
  else document.querySelector('.layout').classList.toggle('collapsed');
};
function setRoomRounds(nextVal) {
  const r = room();
  if (data.run || r.flow === 'independent') return;
  r.rounds = clampRounds(nextVal);
  $('rounds').value = String(r.rounds);
  save();
  render();
}
for (const field of ['memory', 'decision', 'rounds', 'flow']) {
  $(field).onchange = () => {
    if (field === 'rounds') return setRoomRounds($('rounds').value);
    room()[field] = $(field).value;
    save();
    render();
  };
}
if ($('roundsDec')) $('roundsDec').onclick = () => setRoomRounds(clampRounds(room().rounds) - 1);
if ($('roundsInc')) $('roundsInc').onclick = () => setRoomRounds(clampRounds(room().rounds) + 1);
if ($('rounds')?.addEventListener) {
  $('rounds').addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      setRoomRounds($('rounds').value);
      $('rounds').blur?.();
    }
  });
}
$('mode').onchange = () => {
  const val = $('mode').value;
  if (['auto', 'manual', 'api'].includes(val)) {
    const r = room();
    for (const ai of allProviders()) {
      r.aiModes[ai] = (val === 'api' && !supportsOfficialApi(ai)) ? 'auto' : val;
    }
    r.mode = computeAggregateMode(r);
    if (val === 'api' && $('apiSettings')) $('apiSettings').open = true;
    save();
    render();
  }
};
if ($('replyLength')) {
  $('replyLength').onchange = () => { room().replyLength = $('replyLength').value; save(); render(); };
}
if ($('reuseChats')) {
  $('reuseChats').onchange = () => { room().reuseChats = $('reuseChats').checked; save(); render(); };
}
if ($('resetChats')) {
  $('resetChats').onclick = () => {
    if (data.run) return;
    const r = room();
    r.sessionId = uuid();
    r.aiState = {};
    save();
    render();
    status('已重置本討論室的 AI 對話分頁，下次提問將建立全新官方對話');
  };
}
$('locked').onchange = () => { room().locked = $('locked').checked; save(); render(); };
if ($('addPinnedUrl')) {
  $('addPinnedUrl').onclick = async () => {
    if (data.run) return;
    const titleEl = $('pinnedUrlTitle');
    const urlEl = $('pinnedUrlInput');
    let rawUrl = (urlEl?.value || '').trim();
    if (!rawUrl) return status('請先輸入常駐網址');
    if (!/^https?:\/\//i.test(rawUrl)) rawUrl = 'https://' + rawUrl;
    let parsed;
    try { parsed = new URL(rawUrl); } catch { return status('網址格式不正確'); }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return status('僅支援 http / https 網址');
    if (knowledge.pinnedUrls.some(u => u.url === parsed.href)) return status('這個常駐網址已在清單中');
    const customTitle = (titleEl?.value || '').trim().slice(0, 50);
    const item = {
      id: uuid(),
      title: customTitle || parsed.hostname,
      customTitle: Boolean(customTitle),
      url: parsed.href,
      enabled: true,
      text: '',
      fetchedAt: 0,
      error: ''
    };
    knowledge.pinnedUrls.push(item);
    if (titleEl) titleEl.value = '';
    if (urlEl) urlEl.value = '';
    saveKnowledge();
    renderKnowledgePanel();
    if (connection) {
      await fetchPinnedUrlItem(item, false);
    } else {
      status('已儲存常駐網址（連線 Edge 連接器後可自動抓取最新內容）');
    }
  };
}
if ($('pinnedUrlInput')?.addEventListener) {
  $('pinnedUrlInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); $('addPinnedUrl')?.click?.(); }
  });
}
if ($('refreshAllPinnedUrls')) {
  $('refreshAllPinnedUrls').onclick = async () => {
    if (data.run) return;
    if (!connection) return status('請先連線 Edge 連接器再更新常駐網址');
    const enabled = (knowledge.pinnedUrls || []).filter(u => u?.enabled);
    if (!enabled.length) return status('目前沒有已啟用的常駐網址');
    await refreshStalePinnedKnowledge(true);
    status('已完成更新 ' + enabled.length + ' 筆常駐網址');
  };
}
if ($('addMcpServer')) {
  $('addMcpServer').onclick = async () => {
    if (data.run) return;
    const nameEl = $('mcpName');
    const urlEl = $('mcpUrl');
    const tokenEl = $('mcpToken');
    let rawUrl = (urlEl?.value || '').trim();
    if (!rawUrl) return status('請先輸入 Remote MCP 伺服器網址');
    if (!/^https?:\/\//i.test(rawUrl)) rawUrl = 'https://' + rawUrl;
    let parsed;
    try { parsed = new URL(rawUrl); } catch { return status('MCP 網址格式不正確'); }
    const isLocal = parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
    if (parsed.protocol !== 'https:' && !isLocal) {
      return status('MCP 端點僅支援 https://，或本機 http://localhost / http://127.0.0.1');
    }
    const name = (nameEl?.value || '').trim().slice(0, 40) || parsed.hostname;
    const token = (tokenEl?.value || '').trim();
    const srv = {
      id: uuid(),
      name,
      url: parsed.href,
      enabled: true,
      serverInfo: null,
      lastSyncAt: 0,
      lastError: '',
      resources: [],
      tools: []
    };
    knowledge.mcpServers.push(srv);
    if (token) {
      mcpTokens[srv.id] = token;
      saveMcpTokens();
    }
    if (nameEl) nameEl.value = '';
    if (urlEl) urlEl.value = '';
    if (tokenEl) tokenEl.value = '';
    saveKnowledge();
    renderKnowledgePanel();
    if (connection) {
      await discoverMcpServer(srv, false);
    } else {
      status('已儲存 MCP 伺服器（請先連線 Edge 連接器 v0.9.0 後按「探索」）');
    }
  };
}

if ($('schedType')) {
  $('schedType').onchange = syncSchedTypeFields;
  syncSchedTypeFields();
}
if ($('schedUseDraft')) {
  $('schedUseDraft').onclick = () => {
    const q = ($('question')?.value || '').trim();
    if (!q) return status('目前輸入框為空，請先輸入內容');
    if ($('schedPrompt')) $('schedPrompt').value = q;
    status('已將目前輸入框文字帶入排程問題');
  };
}
if ($('cancelEditSchedule')) {
  $('cancelEditSchedule').onclick = () => {
    resetScheduleForm();
    renderSchedulePanel();
    status('已取消編輯排程');
  };
}
if ($('addSchedule')) {
  $('addSchedule').onclick = () => {
    const targetRoomId = $('schedRoom')?.value || data.active;
    const targetRoom = data.rooms.find(x => x.id === targetRoomId);
    if (!targetRoom) return status('請選擇有效的目標討論室');
    const type = $('schedType')?.value || 'once';
    const prompt = ($('schedPrompt')?.value || '').trim();
    if (!prompt) return status('請先輸入時間到時要送出的問題');
    const now = Date.now();
    const editingItem = editingScheduleId ? schedules.find(x => x.id === editingScheduleId) : null;
    let runAt = 0;
    let dailyTime = '09:00';
    let intervalMinutes = 60;
    if (type === 'once') {
      const rawDt = $('schedDateTime')?.value || '';
      const parsed = rawDt ? new Date(rawDt).getTime() : NaN;
      if (!Number.isFinite(parsed)) return status('請選擇有效的執行日期與時間');
      if ((!editingItem || editingItem.enabled || parsed !== editingItem.runAt) && parsed <= now + 5000) {
        return status('單次排程時間必須晚於現在');
      }
      runAt = parsed;
    } else if (type === 'daily') {
      const rawT = ($('schedTime')?.value || '09:00').trim();
      if (!/^\d{1,2}:\d{2}$/.test(rawT)) return status('請輸入正確的時間格式（HH:MM）');
      dailyTime = rawT;
    } else {
      intervalMinutes = Math.max(5, Math.min(1440, parseInt($('schedInterval')?.value, 10) || 60));
    }
    if (editingItem) {
      editingItem.roomId = targetRoom.id;
      editingItem.type = type;
      editingItem.runAt = runAt;
      editingItem.dailyTime = dailyTime;
      editingItem.intervalMinutes = intervalMinutes;
      editingItem.prompt = prompt.slice(0, 6000);
      // 若單次排程原本已執行完（停用），編輯成未來新時間時自動重新啟用
      if (type === 'once' && runAt > now + 5000) {
        editingItem.enabled = true;
      }
      editingItem.nextRunAt = editingItem.enabled ? computeNextRunAt(editingItem, now) : 0;
      editingItem.lastStatus = '已更新設定';
      // 同步更新仍在佇列等候中的副本
      for (const q of scheduleQueue) {
        if (q.scheduleId === editingItem.id) {
          q.roomId = editingItem.roomId;
          q.prompt = editingItem.prompt;
        }
      }
      resetScheduleForm();
      saveSchedules();
      render();
      status('已更新排程：「' + targetRoom.name + '」' + (editingItem.enabled && editingItem.nextRunAt ? ('將於 ' + formatScheduleTime(editingItem.nextRunAt) + ' 執行') : '（目前停用）'));
      return;
    }
    const item = {
      id: uuid(),
      roomId: targetRoom.id,
      type,
      runAt,
      dailyTime,
      intervalMinutes,
      prompt: prompt.slice(0, 6000),
      enabled: true,
      nextRunAt: 0,
      lastRunAt: 0,
      lastStatus: '',
      createdAt: now
    };
    item.nextRunAt = computeNextRunAt(item, now);
    schedules.push(item);
    resetScheduleForm();
    saveSchedules();
    render();
    status('已新增排程：「' + targetRoom.name + '」將於 ' + formatScheduleTime(item.nextRunAt) + ' 自動啟動');
  };
}

$('export').onclick = () => {
  // 匯出備份絕不包含本機 API Key 與 MCP Token
  const backup = {rooms: data.rooms, active: data.active, theme: data.theme, customAis, knowledge, schedules};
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
if ($('imgModalClose')) $('imgModalClose').onclick = () => $('imgModal')?.close?.();
if ($('imgModal')?.addEventListener) {
  $('imgModal').addEventListener('click', e => { if (e.target === $('imgModal')) $('imgModal')?.close?.(); });
}
if ($('fileModalClose')) $('fileModalClose').onclick = () => $('fileModal')?.close?.();
if ($('fileModalCopy')) $('fileModalCopy').onclick = () => copyText(activeModalFile?.textContent || '', '已複製檔案內容');
if ($('fileModalDownload')) $('fileModalDownload').onclick = () => downloadFileData(activeModalFile);
if ($('fileModal')?.addEventListener) {
  $('fileModal').addEventListener('click', e => { if (e.target === $('fileModal')) $('fileModal')?.close?.(); });
}
if ($('roomMenuPin')) {
  $('roomMenuPin').onclick = () => {
    const target = data.rooms.find(x => x.id === roomMenuTargetId);
    closeRoomMenu();
    if (!target) return;
    target.pinned = !target.pinned;
    target.pinnedAt = target.pinned ? Date.now() : 0;
    save();
    render();
    status(target.pinned ? '已釘選「' + target.name + '」到最上方' : '已取消釘選「' + target.name + '」');
  };
}
if ($('roomMenuRename')) {
  $('roomMenuRename').onclick = () => {
    const id = roomMenuTargetId;
    closeRoomMenu();
    renameRoomById(id);
  };
}
if ($('roomMenuDelete')) {
  $('roomMenuDelete').onclick = () => {
    const id = roomMenuTargetId;
    closeRoomMenu();
    if (data.rooms.length <= 1 || data.run) return;
    const target = data.rooms.find(x => x.id === id);
    if (!target) return;
    if (!confirm('確定要刪除討論室「' + target.name + '」嗎？')) return;
    data.rooms = data.rooms.filter(x => x.id !== id);
    if (data.active === id) data.active = sortedRooms()[0].id;
    const beforeSched = schedules.length;
    schedules = schedules.filter(s => s.roomId !== id);
    scheduleQueue = scheduleQueue.filter(q => q.roomId !== id);
    if (editingScheduleId && !schedules.some(s => s.id === editingScheduleId)) resetScheduleForm();
    if (schedules.length !== beforeSched) saveSchedules();
    save();
    render();
    status('已刪除討論室「' + target.name + '」');
  };
}
if ($('roomName')?.addEventListener) {
  $('roomName').title = '雙擊可快速重新命名討論室';
  $('roomName').addEventListener('dblclick', () => renameRoomById(data.active));
}
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('click', e => {
    const menu = $('roomMenu');
    if (menu && !menu.hidden && !menu.contains?.(e.target)) closeRoomMenu();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeRoomMenu(); });
}

let scrollFabRaf = 0;
function updateScrollFab() {
  scrollFabRaf = 0;
  const el = $('messages');
  const fab = $('scrollFab');
  if (!el || !fab) return;
  const maxScroll = (el.scrollHeight || 0) - (el.clientHeight || 0);
  const canScroll = maxScroll > 80;
  fab.hidden = !canScroll;
  if (!canScroll) return;
  const topBtn = $('scrollTop');
  const botBtn = $('scrollBottom');
  if (topBtn) topBtn.classList?.toggle('at-edge', (el.scrollTop || 0) <= 40);
  if (botBtn) botBtn.classList?.toggle('at-edge', maxScroll - (el.scrollTop || 0) <= 40);
}
function scheduleScrollFabUpdate() {
  if (typeof requestAnimationFrame === 'function') {
    if (!scrollFabRaf) scrollFabRaf = requestAnimationFrame(updateScrollFab);
  } else {
    updateScrollFab();
  }
}
function snapMessagesToBottomNow() {
  const el = $('messages');
  if (!el) return;
  const last = el.lastElementChild;
  if (last && typeof last.scrollIntoView === 'function') {
    try { last.scrollIntoView({block: 'end', behavior: 'instant'}); }
    catch { last.scrollIntoView(false); }
  }
  el.scrollTop = el.scrollHeight;
  updateScrollFab();
}
function jumpMessagesToBottom() {
  snapMessagesToBottomNow();
  // 因長對話中歷史訊息採 content-visibility: auto 估算高度，捲到底時連續收斂確保 100% 貼齊最底端
  let tries = 0;
  const settle = () => {
    const el = $('messages');
    if (!el) return;
    const gap = (el.scrollHeight || 0) - (el.clientHeight || 0) - (el.scrollTop || 0);
    if (gap > 2) snapMessagesToBottomNow();
    else updateScrollFab();
    tries++;
    if (tries < 6) setTimeout(settle, tries <= 2 ? 50 : 120);
  };
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(settle);
  else setTimeout(settle, 50);
}
let activeMessageScrollToken = 0;
function scrollToMessageTop(article) {
  const el = $('messages');
  if (!el || !article) return;
  const token = ++activeMessageScrollToken;
  const alignOnce = () => {
    if (token !== activeMessageScrollToken) return false;
    if (typeof article.getBoundingClientRect === 'function' && typeof el.getBoundingClientRect === 'function') {
      const targetTop = el.getBoundingClientRect().top + 16;
      const delta = article.getBoundingClientRect().top - targetTop;
      if (Math.abs(delta) <= 3) return false;
      if (delta < 0 && (el.scrollTop || 0) <= 0) return false;
      el.scrollTop = Math.max(0, (el.scrollTop || 0) + delta);
      updateScrollFab();
      return true;
    }
    if (typeof article.scrollIntoView === 'function') {
      try { article.scrollIntoView({block: 'start', behavior: 'instant'}); }
      catch { article.scrollIntoView(true); }
    }
    updateScrollFab();
    return false;
  };
  // 先即時捲動到該則回覆的頂端，再連續微調校正，徹底避免 content-visibility: auto 展開舊訊息高度導致偏移到別則回覆
  alignOnce();
  let tries = 0;
  const settle = () => {
    if (token !== activeMessageScrollToken) return;
    alignOnce();
    tries++;
    if (tries < 6) setTimeout(settle, tries <= 2 ? 40 : 90);
  };
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(settle);
  else setTimeout(settle, 40);
}
function jumpMessagesToTop() {
  const el = $('messages');
  if (!el) return;
  const first = el.firstElementChild;
  if (first && typeof first.scrollIntoView === 'function') {
    try { first.scrollIntoView({block: 'start', behavior: 'instant'}); }
    catch { first.scrollIntoView(true); }
  }
  el.scrollTop = 0;
  setTimeout(() => {
    if ($('messages')) {
      $('messages').scrollTop = 0;
      updateScrollFab();
    }
  }, 60);
}
if ($('scrollBottom')) $('scrollBottom').onclick = jumpMessagesToBottom;
if ($('scrollTop')) $('scrollTop').onclick = jumpMessagesToTop;
if ($('messages')?.addEventListener) {
  $('messages').addEventListener('scroll', scheduleScrollFabUpdate, {passive: true});
  const cancelAutoScroll = () => { activeMessageScrollToken++; };
  $('messages').addEventListener('wheel', cancelAutoScroll, {passive: true});
  $('messages').addEventListener('touchstart', cancelAutoScroll, {passive: true});
}
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('resize', scheduleScrollFabUpdate, {passive: true});
}

if ($('vaultUrl')) {
  $('vaultUrl').onchange = () => {
    vaultConfig.url = ($('vaultUrl').value || '').trim() || DEFAULT_VAULT_URL;
    saveVaultConfig();
    refreshVaultFiles(false);
  };
}
if ($('vaultKey')) {
  const syncKey = (announce = false) => {
    vaultConfig.key = ($('vaultKey').value || '').trim();
    saveVaultConfig();
    if (announce) status(vaultConfig.key ? '已儲存暫存站寫入密鑰（僅存在本機瀏覽器）' : '已清除暫存站寫入密鑰');
  };
  $('vaultKey').oninput = () => syncKey(false);
  $('vaultKey').onchange = () => syncKey(true);
}
if ($('vaultAutoUpload')) {
  $('vaultAutoUpload').onchange = () => {
    vaultConfig.autoUpload = Boolean($('vaultAutoUpload').checked);
    saveVaultConfig();
  };
}
if ($('vaultIncludeText')) {
  $('vaultIncludeText').onchange = () => {
    vaultConfig.includeText = Boolean($('vaultIncludeText').checked);
    saveVaultConfig();
    if (vaultConfig.includeText) ensureSelectedVaultTexts(room());
  };
}
if ($('vaultFilterRoom')) {
  $('vaultFilterRoom').onchange = () => {
    vaultConfig.filterCurrentRoom = Boolean($('vaultFilterRoom').checked);
    saveVaultConfig();
    renderVaultPanel();
  };
}
if ($('vaultRefreshBtn')) {
  $('vaultRefreshBtn').onclick = () => refreshVaultFiles(false);
}
if ($('vaultUploadInput')) {
  $('vaultUploadInput').onchange = async () => {
    await uploadLocalFilesToVault($('vaultUploadInput').files);
    $('vaultUploadInput').value = '';
  };
}
if ($('vaultFolderInput')) {
  $('vaultFolderInput').onchange = async () => {
    try {
      status('正在掃描專案資料夾（自動略過大型音訊、字型與編譯快取）…');
      const extracted = await extractProjectFromFolder($('vaultFolderInput').files);
      if (extracted) {
        await uploadProjectEntriesToVault(extracted.projectName, extracted.allEntries, extracted.textEntries);
      }
    } catch (err) {
      status('專案資料夾上傳失敗：' + (err?.message || '未知錯誤'));
    }
    $('vaultFolderInput').value = '';
  };
}
if ($('vaultSettings')) {
  $('vaultSettings').ontoggle = () => {
    if ($('vaultSettings').open && !vaultLoadedOnce && !vaultLoading) {
      refreshVaultFiles(true);
    }
  };
}

render();
if (data.run) {
  status('已恢復上次進度，可繼續讀回');
  if (data.run.current) showManual('重新整理後已暫停。繼續讀回會查詢原回合。');
}
check();
if (typeof fetch === 'function' && normalizedVaultBase()) {
  refreshVaultFiles(true);
}
if (typeof setInterval === 'function') {
  setInterval(checkSchedules, 10000);
}
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkSchedules();
  });
}
if (schedules.length || scheduleQueue.length) {
  setTimeout(checkSchedules, 1500);
}
