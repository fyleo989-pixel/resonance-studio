export async function runPageAction(m) {
  const host = location.hostname;
  const configuration = {
    'chatgpt.com': {
      composer: [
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
      user: [
        '[data-message-author-role="user"]',
        'article[data-turn="user"]',
        '[data-turn="user"]'
      ],
      answers: [
        'article[data-turn="assistant"]',
        '[data-turn="assistant"]',
        '[data-message-author-role="assistant"]',
        'article[data-testid^="conversation-turn-"]',
        '[data-testid^="conversation-turn-"]'
      ],
      send: [
        'button[data-testid="send-button"]',
        '#composer-submit-button',
        'button[data-testid="composer-send-button"]',
        'button[aria-label="Send prompt"]',
        'button[aria-label="Send message"]',
        'button[aria-label="傳送提示"]',
        'button[aria-label="傳送訊息"]',
        'button[aria-label="发送消息"]',
        'button[aria-label="Send" i]',
        'button[aria-label="傳送"]',
        'button[aria-label="送出"]',
        'button[aria-label="发送"]',
        'button[title="Send" i]',
        'button[title="傳送"]'
      ],
      stop: [
        'button[data-testid="stop-button"]',
        '[data-testid="stop-button"]',
        'button[data-testid*="stop" i]',
        'button[aria-label="Stop generating"]',
        'button[aria-label="Stop streaming"]',
        'button[aria-label="Stop"]',
        'button[aria-label*="Stop generating" i]',
        'button[aria-label*="Stop streaming" i]',
        'button[aria-label*="Stop response" i]',
        'button[aria-label*="停止"]',
        'button[aria-label*="中斷"]'
      ],
      streaming: [
        '.result-streaming',
        '[data-is-streaming="true"]',
        '[data-testid="streaming-indicator"]'
      ],
      complete: [
        'button[data-testid="copy-turn-action-button"]',
        'button[data-testid="good-response-turn-action-button"]',
        'button[data-testid="bad-response-turn-action-button"]',
        'button[aria-label*="Copy" i]',
        'button[aria-label*="複製"]',
        'button[aria-label*="复制"]',
        'button[aria-label*="Good response" i]',
        'button[aria-label*="Regenerate" i]',
        'button[aria-label*="重新產生"]',
        'button[aria-label*="重新生成"]'
      ],
      conversation: /^(?:\/g\/[^/]+)?\/c\/[^/?#]+(?:\/[^/?#]+)?$/,
      landing: /^(?:\/g\/[^/]+(?:\/project)?)?\/?$/
    },
    'claude.ai': {
      composer: [
        '.ProseMirror[contenteditable="true"]',
        'div[contenteditable="true"][role="textbox"]',
        'fieldset [contenteditable="true"]'
      ],
      user: ['[data-testid="user-message"]'],
      answers: [
        '[data-testid="assistant-message"]',
        '.font-claude-response',
        '.font-claude-message',
        '[data-is-streaming] .standard-markdown',
        '[data-is-streaming]'
      ],
      send: [
        'button[data-testid="send-button"]',
        'button[aria-label="Send message"]',
        'button[aria-label="Send Message"]',
        'button[aria-label*="Send" i]',
        'button[aria-label*="傳送"]',
        'button[aria-label*="發送"]',
        'button[aria-label*="送出"]',
        'button[aria-label*="发送"]'
      ],
      stop: [
        'button[aria-label="Stop response"]',
        'button[data-testid="stop-button"]',
        'button[aria-label*="Stop response" i]',
        'button[aria-label*="Stop generating" i]',
        'button[aria-label*="停止"]'
      ],
      streaming: [
        '[data-is-streaming="true"]'
      ],
      complete: [
        'button[data-testid="action-bar-copy"]',
        'button[data-testid*="copy" i]',
        'button[aria-label*="Copy" i]',
        'button[aria-label*="複製"]',
        'button[aria-label*="复制"]',
        'button[aria-label*="Retry" i]',
        'button[aria-label*="重試"]'
      ],
      conversation: /^(?:\/chat\/[\w-]+|\/project\/[\w-]+)$/,
      landing: /^(?:\/new)?\/?$/
    },
    'gemini.google.com': {
      composer: [
        'rich-textarea .ql-editor',
        'rich-textarea [contenteditable="true"]',
        'rich-textarea [contenteditable="plaintext-only"]',
        'rich-textarea [contenteditable]',
        'rich-textarea textarea',
        '.ql-editor[contenteditable]',
        '.text-input-field [contenteditable]',
        '.text-input-field textarea',
        '[role="textbox"][contenteditable="true"]',
        '[role="textbox"][contenteditable="plaintext-only"]',
        '[role="textbox"][contenteditable]',
        '[contenteditable][aria-label*="Gemini" i]',
        '[contenteditable][aria-label*="輸入"]',
        '[contenteditable][aria-label*="詢問"]',
        '[contenteditable][data-placeholder]',
        'main [contenteditable="true"]',
        'main [contenteditable="plaintext-only"]',
        'main textarea',
        'textarea'
      ],
      user: [
        'user-query .query-text',
        'user-query .user-query-content',
        'user-query',
        '.user-query-bubble-with-background'
      ],
      answers: [
        'model-response message-content',
        'model-response .markdown',
        '.model-response-text',
        'message-content',
        'model-response'
      ],
      send: [
        'button.send-button:not(.stop)',
        'button[aria-label^="Send" i]',
        'button[aria-label*="Send" i]',
        'button[aria-label*="傳送"]',
        'button[aria-label*="提交"]',
        'button[aria-label*="送出"]',
        'button[aria-label*="發送"]',
        'button[aria-label*="发送"]'
      ],
      stop: [
        'button.stop-button',
        'button.send-button.stop',
        'button[aria-label*="Stop response" i]',
        'button[aria-label*="Stop generating" i]',
        'button[aria-label*="停止"]'
      ],
      streaming: [
        'model-response .avatar_spinner_animation',
        'model-response [aria-busy="true"]'
      ],
      complete: [
        'copy-button',
        'button[data-test-id="copy-button"]',
        'message-actions button',
        'button[aria-label*="Copy" i]',
        'button[aria-label*="複製"]',
        'button[aria-label*="复制"]'
      ],
      conversation: /^(?:\/u\/\d+)?\/(?:app|gem\/[^/]+)\/[\w-]+$/,
      landing: /^(?:\/u\/\d+)?\/(?:app|gem\/[^/]+)?\/?$/
    },
    'aistudio.google.com': {
      composer: [
        'ms-prompt-input-wrapper textarea',
        'ms-autosize-textarea textarea',
        'textarea[aria-label*="Type something" i]',
        'textarea[aria-label*="prompt" i]',
        'textarea[placeholder*="Type something" i]',
        'textarea[placeholder*="Start typing" i]',
        'textarea[placeholder*="輸入"]',
        'footer textarea',
        'main textarea',
        'textarea'
      ],
      user: [
        'ms-chat-turn[data-turn-role="User"]',
        '.chat-turn-container.user',
        '[data-turn-role="User"]',
        '.user-prompt-container'
      ],
      answers: [
        'ms-chat-turn[data-turn-role="Model"] ms-cmark-node',
        'ms-chat-turn[data-turn-role="Model"] .turn-content',
        'ms-chat-turn[data-turn-role="Model"]',
        '.chat-turn-container.model .turn-content',
        '.chat-turn-container.model',
        '[data-turn-role="Model"]',
        '.model-prompt-container'
      ],
      send: [
        'ms-run-button button:not([disabled])',
        'run-button button:not([disabled])',
        'button[aria-label="Run"]',
        'button[aria-label*="Run" i]',
        'button[aria-label*="執行"]',
        'button[aria-label*="Send" i]',
        'button[type="submit"]'
      ],
      stop: [
        'ms-run-button button[aria-label*="Stop" i]',
        'button[aria-label*="Stop" i]',
        'button[aria-label*="停止"]',
        'button[aria-label*="Cancel" i]'
      ],
      streaming: [
        'ms-chat-turn[data-turn-role="Model"] .loading',
        'ms-chat-turn [aria-busy="true"]',
        '.running-indicator'
      ],
      complete: [
        'ms-chat-turn-options button',
        'button[aria-label*="Copy" i]',
        'button[aria-label*="複製"]',
        'button[aria-label*="Good response" i]',
        'button[aria-label*="Rerun" i]'
      ],
      conversation: /^\/(?:u\/\d+\/)?prompts\/(?!new_chat\b)[\w-]+/,
      landing: /^\/(?:u\/\d+\/)?(?:prompts(?:\/new_chat)?)?\/?$/
    },
    'grok.com': {
      composer: [
        '.ProseMirror[contenteditable="true"]',
        'div[contenteditable="true"][role="textbox"]',
        'textarea[aria-label*="Ask" i]',
        'textarea[placeholder*="Ask" i]',
        'textarea[placeholder*="Grok" i]',
        'form textarea',
        'main [contenteditable="true"]',
        'main textarea',
        'textarea'
      ],
      user: [
        '[data-testid="user-message"]',
        '[data-author="user"]',
        '[data-message-author-role="user"]'
      ],
      answers: [
        '[class*="response-content-markdown"]',
        '[data-testid="assistant-message"]',
        '[data-testid*="assistant-message" i]',
        '.markdown',
        '.prose',
        '.message-bubble'
      ],
      send: [
        'button[type="submit"]',
        'button[aria-label*="Submit" i]',
        'button[aria-label*="Send" i]',
        'button[aria-label*="傳送"]',
        'button[aria-label*="送出"]',
        'button[aria-label*="发送"]'
      ],
      stop: [
        'button[aria-label*="Stop" i]',
        'button[aria-label*="停止"]'
      ],
      streaming: ['[data-is-streaming="true"]', '[aria-busy="true"]'],
      complete: [
        'button[aria-label*="Copy" i]',
        'button[aria-label*="複製"]',
        'button[aria-label*="复制"]',
        'button[aria-label*="Regenerate" i]',
        'button[aria-label*="重新產生"]'
      ],
      conversation: /^\/(?:c|chat)\/[\w-]+/,
      landing: /^\/?$/
    },
    'chat.deepseek.com': {
      composer: [
        'textarea#chat-input',
        'textarea[placeholder*="DeepSeek" i]',
        'textarea[placeholder*="訊息"]',
        'textarea[placeholder*="消息"]',
        'textarea[placeholder*="Message" i]',
        'main textarea',
        'textarea'
      ],
      user: [
        '[class*="fbb737a4"]',
        '[data-testid*="user" i]',
        '[class*="user-message" i]'
      ],
      answers: [
        '.ds-markdown--block',
        '.ds-markdown',
        '[class*="ds-message"] .ds-markdown',
        '.markdown',
        '.prose'
      ],
      send: [
        'div[role="button"][aria-disabled="false"]',
        'button[type="submit"]',
        'button[aria-label*="Send" i]',
        'button[aria-label*="傳送"]',
        'button[aria-label*="发送"]'
      ],
      stop: [
        'button[aria-label*="Stop" i]',
        'button[aria-label*="停止"]'
      ],
      streaming: ['[aria-busy="true"]'],
      complete: [
        'button[aria-label*="Copy" i]',
        'button[aria-label*="複製"]',
        'button[aria-label*="复制"]',
        'button[aria-label*="Regenerate" i]'
      ],
      conversation: /^\/a\/chat\/s\/[\w-]+/,
      landing: /^\/(?:a\/chat)?\/?$/
    },
    'www.perplexity.ai': {
      composer: [
        '#ask-input',
        'div[contenteditable="true"][role="textbox"]',
        'textarea[placeholder*="Ask" i]',
        'textarea[placeholder*="詢問"]',
        'textarea[placeholder*="問"]',
        'textarea[placeholder*="Follow" i]',
        'main [contenteditable="true"]',
        'main textarea',
        'textarea'
      ],
      user: [
        'h1',
        '[data-testid*="query" i]',
        '[class*="query-text" i]'
      ],
      answers: [
        '[id^="markdown-content"]',
        '.prose',
        '.markdown',
        '[class*="prose"]'
      ],
      send: [
        'button[aria-label="Submit"]',
        'button[aria-label*="Submit" i]',
        'button[aria-label*="Send" i]',
        'button[data-testid="submit-button"]',
        'button[type="submit"]'
      ],
      stop: [
        'button[aria-label*="Stop" i]',
        'button[aria-label*="停止"]'
      ],
      streaming: ['[aria-busy="true"]'],
      complete: [
        'button[aria-label*="Copy" i]',
        'button[aria-label*="複製"]',
        'button[aria-label*="Rewrite" i]',
        'button[aria-label*="Share" i]'
      ],
      conversation: /^\/search\/.+/,
      landing: /^\/?$/
    },
    'copilot.microsoft.com': {
      composer: [
        '#userInput',
        'textarea[name="searchbox"]',
        'textarea[placeholder*="Copilot" i]',
        'textarea[aria-label*="Copilot" i]',
        'div[contenteditable="true"][role="textbox"]',
        'main textarea',
        'textarea'
      ],
      user: [
        '[data-content="user-message"]',
        '[data-testid="user-message"]',
        '[class*="user-message" i]'
      ],
      answers: [
        '[data-content="ai-message"]',
        '[data-testid="ai-message"]',
        '[class*="ai-message" i]',
        '.prose',
        '.markdown'
      ],
      send: [
        'button[data-testid="submit-button"]',
        'button[aria-label*="Submit" i]',
        'button[aria-label*="Send" i]',
        'button[aria-label*="傳送"]',
        'button[aria-label*="送出"]',
        'button[type="submit"]'
      ],
      stop: [
        'button[aria-label*="Stop" i]',
        'button[aria-label*="停止"]'
      ],
      streaming: ['[aria-busy="true"]'],
      complete: [
        'button[aria-label*="Copy" i]',
        'button[aria-label*="複製"]',
        'button[aria-label*="复制"]',
        'button[data-testid*="copy" i]'
      ],
      conversation: /^\/chats\/[\w-]+/,
      landing: /^\/(?:chats)?\/?$/
    },
    'chat.qwen.ai': {
      composer: [
        '#chat-input',
        'textarea[placeholder*="Qwen" i]',
        'textarea[placeholder*="幫"]',
        'textarea[placeholder*="帮"]',
        'div[contenteditable="true"][role="textbox"]',
        'main [contenteditable="true"]',
        'main textarea',
        'textarea'
      ],
      user: [
        '[class*="user-message" i]',
        '[data-role="user"]'
      ],
      answers: [
        '.response-message-content',
        '.markdown-body',
        '.markdown',
        '.prose'
      ],
      send: [
        'button#send-message-button',
        'button[type="submit"]',
        'button[aria-label*="Send" i]',
        'button[aria-label*="傳送"]',
        'button[aria-label*="发送"]'
      ],
      stop: [
        'button[aria-label*="Stop" i]',
        'button[aria-label*="停止"]'
      ],
      streaming: ['[aria-busy="true"]'],
      complete: [
        'button[aria-label*="Copy" i]',
        'button[aria-label*="複製"]',
        'button[aria-label*="复制"]',
        'button[aria-label*="Regenerate" i]'
      ],
      conversation: /^\/c\/[\w-]+/,
      landing: /^\/?$/
    },
    'www.kimi.com': {
      composer: [
        '.chat-input-editor[contenteditable="true"]',
        'div[data-lexical-editor="true"][contenteditable="true"]',
        'div[contenteditable="true"][role="textbox"]',
        'main [contenteditable="true"]',
        'main textarea',
        'textarea'
      ],
      user: [
        '[class*="chat-content-item-user"]',
        '[class*="user-message" i]'
      ],
      answers: [
        '[class*="chat-content-item-assistant"] .markdown',
        '.segment-content-box',
        '.markdown-body',
        '.markdown',
        '.prose'
      ],
      send: [
        '.send-button',
        'button[class*="send-button"]',
        'div[class*="send-button"]',
        'button[aria-label*="發送"]',
        'button[aria-label*="发送"]',
        'button[aria-label*="Send" i]',
        'button[type="submit"]'
      ],
      stop: [
        'button[aria-label*="Stop" i]',
        'button[aria-label*="停止"]',
        '[class*="stop-button" i]'
      ],
      streaming: ['[aria-busy="true"]'],
      complete: [
        'button[aria-label*="Copy" i]',
        'button[aria-label*="複製"]',
        'button[aria-label*="复制"]'
      ],
      conversation: /^\/chat\/[\w-]+/,
      landing: /^\/?$/
    },
    'chat.mistral.ai': {
      composer: [
        '.ProseMirror[contenteditable="true"]',
        'div[contenteditable="true"][role="textbox"]',
        'textarea[placeholder*="Ask" i]',
        'textarea[placeholder*="Mistral" i]',
        'form textarea',
        'main [contenteditable="true"]',
        'main textarea',
        'textarea'
      ],
      user: [
        '[data-message-author-role="user"]',
        '[data-testid*="user-message" i]'
      ],
      answers: [
        '[data-message-author-role="assistant"]',
        '.prose',
        '.markdown'
      ],
      send: [
        'button[type="submit"]',
        'button[aria-label*="Send" i]',
        'button[aria-label*="Submit" i]',
        'button[aria-label*="傳送"]'
      ],
      stop: [
        'button[aria-label*="Stop" i]',
        'button[aria-label*="停止"]'
      ],
      streaming: ['[data-is-streaming="true"]', '[aria-busy="true"]'],
      complete: [
        'button[aria-label*="Copy" i]',
        'button[aria-label*="複製"]',
        'button[aria-label*="Regenerate" i]'
      ],
      conversation: /^\/chat\/[\w-]+/,
      landing: /^\/(?:chat)?\/?$/
    }
  };
  // 別名網域共用設定
  configuration['perplexity.ai'] = configuration['www.perplexity.ai'];
  configuration['kimi.com'] = configuration['www.kimi.com'];
  configuration['kimi.moonshot.cn'] = configuration['www.kimi.com'];

  // 通用智慧偵測設定：支援使用者自由新增的其他網頁版 AI
  const genericConfig = {
    composer: [
      '.ProseMirror[contenteditable="true"]',
      'div[contenteditable="true"][role="textbox"]',
      'form [contenteditable="true"]',
      'main [contenteditable="true"]',
      'form textarea',
      'main textarea',
      '[contenteditable="true"]',
      'textarea'
    ],
    user: [
      '[data-message-author-role="user"]',
      '[data-testid*="user-message" i]',
      '[class*="user-message" i]'
    ],
    answers: [
      '[data-message-author-role="assistant"]',
      '[data-testid*="assistant-message" i]',
      '.markdown-body',
      '.markdown',
      '.prose'
    ],
    send: [
      'button[data-testid*="send" i]',
      'button[data-testid*="submit" i]',
      'button[type="submit"]',
      'button[aria-label*="Send" i]',
      'button[aria-label*="Submit" i]',
      'button[aria-label*="傳送"]',
      'button[aria-label*="送出"]',
      'button[aria-label*="發送"]',
      'button[aria-label*="发送"]'
    ],
    stop: [
      'button[aria-label*="Stop" i]',
      'button[aria-label*="停止"]',
      'button[data-testid*="stop" i]'
    ],
    streaming: ['[data-is-streaming="true"]', '[aria-busy="true"]'],
    complete: [
      'button[aria-label*="Copy" i]',
      'button[aria-label*="複製"]',
      'button[aria-label*="复制"]',
      'button[data-testid*="copy" i]'
    ],
    conversation: /^\/.+/,
    landing: /^\/?$/
  };

  const config = configuration[host] || (m?.allowGeneric ? genericConfig : null);
  if (!config) return {origin: location.origin, error: '目前位於不支援的網站'};

  const normal = text => (text || '').replace(/[\s\u200b]+/g, '');
  function visible(el) {
    if (!el) return false;
    if (el.getClientRects().length > 0) return true;
    try {
      const style = getComputedStyle(el);
      if (style.display === 'contents' && style.visibility !== 'hidden') {
        return (el.textContent || '').trim().length > 0 || el.children.length > 0;
      }
    } catch {}
    return false;
  }

  function getRoots(start = document) {
    const roots = [start];
    for (let i = 0; i < roots.length; i++) {
      let elements = [];
      try { elements = roots[i].querySelectorAll('*'); } catch {}
      for (const el of elements) {
        if (el.shadowRoot) roots.push(el.shadowRoot);
      }
    }
    return roots;
  }

  function queryIn(start, selector) {
    const out = [];
    for (const root of getRoots(start)) {
      try { out.push(...root.querySelectorAll(selector)); } catch {}
    }
    return out;
  }

  const query = selector => queryIn(document, selector);
  const first = selectors => (selectors || []).flatMap(query).find(visible);

  function parentCrossingShadow(el) {
    if (!el) return null;
    if (el.parentElement) return el.parentElement;
    const root = el.getRootNode?.();
    return root && root.host ? root.host : null;
  }

  function containsCrossingShadow(container, target) {
    let cur = target;
    while (cur) {
      if (cur === container) return true;
      cur = parentCrossingShadow(cur);
    }
    return false;
  }

  function topDocumentNode(el) {
    let cur = el;
    while (cur) {
      const root = cur.getRootNode?.();
      if (root === document) return cur;
      if (root && root.host) cur = root.host;
      else return cur;
    }
    return el;
  }

  function isAfter(anchor, el) {
    if (!anchor || !el || anchor === el) return false;
    if (containsCrossingShadow(anchor, el) || containsCrossingShadow(el, anchor)) return false;
    const pos = anchor.compareDocumentPosition(el);
    if (!(pos & Node.DOCUMENT_POSITION_DISCONNECTED)) {
      return Boolean(pos & Node.DOCUMENT_POSITION_FOLLOWING) &&
        !(pos & Node.DOCUMENT_POSITION_CONTAINED_BY);
    }
    const topA = topDocumentNode(anchor);
    const topB = topDocumentNode(el);
    if (!topA || !topB || topA === topB) return false;
    return Boolean(topA.compareDocumentPosition(topB) & Node.DOCUMENT_POSITION_FOLLOWING);
  }

  function composer() {
    let firstAmbiguous = null;
    for (const selector of config.composer) {
      const candidates = query(selector)
        .filter(visible)
        .filter(el => !el.disabled && el.getAttribute?.('aria-disabled') !== 'true')
        .filter(el => el.tagName === 'TEXTAREA' || el.tagName === 'INPUT' ||
          (el.isContentEditable && el.getAttribute?.('contenteditable') !== 'false'));
      if (candidates.length === 1) return {element: candidates[0], selector};
      if (candidates.length > 1) {
        const scoped = candidates.filter(el => el.closest?.('rich-textarea, form, main'));
        if (scoped.length === 1) return {element: scoped[0], selector};
        if (!firstAmbiguous) firstAmbiguous = {element: null, selector, ambiguous: true};
      }
    }
    return firstAmbiguous || {element: null, selector: null};
  }

  function list(selectors) {
    for (const selector of selectors) {
      const found = query(selector).filter(visible);
      if (found.length) return found;
    }
    return [];
  }

  function path() {
    let pathname = location.pathname;
    try {
      if (window.top.location.origin === location.origin) pathname = window.top.location.pathname;
    } catch {}
    const route = pathname.replace(/\/$/, '');
    if (config.conversation.test(route)) return route;
    if (config.landing.test(route)) return '';
    // 若仍在該 AI 網域且頁面上確實看得到聊天輸入框或對話訊息，不因新路由格式直接中斷
    if (!/^\/(?:auth|login|signin|signup|pricing|settings|account|privacy|terms)\b/i.test(route)) {
      if (composer().element || list(config.user).length > 0 || list(config.answers).length > 0) {
        return route;
      }
    }
    throw Error('分頁離開支援的聊天畫面（目前路徑：' + (pathname || '/') + '）');
  }

  function editableRawText(input) {
    const parts = [];
    function walk(node) {
      if (!node) return;
      if (node.nodeType === Node.TEXT_NODE) {
        if (node.nodeValue) parts.push(node.nodeValue);
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE && node.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) return;
      if (node.nodeType === Node.ELEMENT_NODE) {
        const tag = node.tagName;
        if (tag === 'BR') { parts.push('\n'); return; }
        if (tag === 'STYLE' || tag === 'SCRIPT' || tag === 'NOSCRIPT') return;
        if (node.getAttribute?.('aria-hidden') === 'true' || node.classList?.contains('sr-only')) return;
        if (BLOCK_TAGS.has(tag) && parts.length && !parts[parts.length - 1].endsWith('\n')) parts.push('\n');
      }
      for (const child of node.childNodes || []) walk(child);
    }
    walk(input);
    return parts.join('');
  }

  function inputText(input) {
    if (typeof input.value === 'string') return input.value;
    const inner = input.innerText || '';
    const placeholder = input.getAttribute?.('data-placeholder') || input.getAttribute?.('aria-placeholder') || '';
    const innerNorm = normal(inner);
    if (placeholder && innerNorm === normal(placeholder)) return '';
    // contenteditable 若因捲動或 content-visibility: auto 略過上方段落排版，innerText 會遺漏開頭文字；
    // 在輸入框非空（或含共鳴回合標記）時，改取更完整的 DOM 文字內容。
    const raw = editableRawText(input);
    const rawNorm = normal(raw);
    if (placeholder && rawNorm === normal(placeholder)) return '';
    if (!innerNorm && !raw.includes('〔共鳴回合 ')) return '';
    return rawNorm.length > innerNorm.length ? raw : inner;
  }

  const BLOCK_TAGS = new Set(['P', 'DIV', 'LI', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'PRE', 'BLOCKQUOTE', 'SECTION', 'ARTICLE', 'TR', 'HR']);

  function cleanText(el) {
    if (!el) return '';
    const parts = [];
    const appendNewline = () => {
      if (parts.length && !parts[parts.length - 1].endsWith('\n')) parts.push('\n');
    };
    function walk(node) {
      if (!node) return;
      if (node.nodeType === Node.TEXT_NODE) {
        const val = node.nodeValue || '';
        if (val.trim()) parts.push(val);
        else if (val.includes(' ') && parts.length && !/\s$/.test(parts[parts.length - 1])) parts.push(' ');
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE && node.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) return;
      let isBlock = false;
      if (node.nodeType === Node.ELEMENT_NODE) {
        const tag = node.tagName;
        if (tag === 'BR') { parts.push('\n'); return; }
        if (tag === 'BUTTON' || tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' ||
            tag === 'SVG' || tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT' ||
            tag === 'FORM' || tag === 'NAV') return;
        const role = node.getAttribute?.('role');
        if (role === 'button' || role === 'toolbar' || role === 'menu' || role === 'menubar') return;
        if (node.getAttribute?.('aria-hidden') === 'true') return;
        if (node.classList?.contains('sr-only')) return;
        try {
          const st = getComputedStyle(node);
          if (st.display === 'none' || st.visibility === 'hidden') return;
        } catch {}
        isBlock = BLOCK_TAGS.has(tag);
        if (isBlock) appendNewline();
      }
      if (node.shadowRoot) walk(node.shadowRoot);
      for (const child of node.childNodes || []) walk(child);
      if (isBlock) appendNewline();
    }
    walk(el);
    return parts.join('').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  function shouldSkipNode(node) {
    if (!node || node.nodeType !== Node.ELEMENT_NODE) return false;
    const tag = node.tagName;
    if (tag === 'BUTTON' || tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' ||
        tag === 'SVG' || tag === 'CANVAS' || tag === 'PICTURE' || tag === 'SOURCE' ||
        tag === 'IFRAME' || tag === 'OBJECT' || tag === 'EMBED' ||
        tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT' ||
        tag === 'FORM' || tag === 'NAV') return true;
    const role = node.getAttribute?.('role');
    if (role === 'button' || role === 'toolbar' || role === 'menu' || role === 'menubar') return true;
    if (node.getAttribute?.('aria-hidden') === 'true') return true;
    if (node.classList?.contains('sr-only')) return true;
    try {
      const st = getComputedStyle(node);
      if (st.display === 'none' || st.visibility === 'hidden') return true;
    } catch {}
    return false;
  }

  function domToMarkdown(rootEl) {
    if (!rootEl) return '';

    function renderChildren(node, ctx) {
      let out = '';
      if (node.shadowRoot) out += renderChildren(node.shadowRoot, ctx);
      for (const child of node.childNodes || []) {
        out += renderNode(child, ctx);
      }
      return out;
    }

    function renderTable(tableEl) {
      const rows = [];
      const trList = [...tableEl.querySelectorAll('tr')].filter(tr => !shouldSkipNode(tr));
      for (const tr of trList) {
        const cells = [...tr.children]
          .filter(c => (c.tagName === 'TH' || c.tagName === 'TD') && !shouldSkipNode(c))
          .map(cell => {
            const cellMd = renderChildren(cell, {inTableCell: true})
              .replace(/\r?\n+/g, ' ')
              .replace(/\|/g, '\\|')
              .replace(/\s+/g, ' ')
              .trim();
            return cellMd;
          });
        if (cells.length) rows.push(cells);
      }
      if (!rows.length) return '';
      const colCount = Math.max(...rows.map(r => r.length));
      const padRow = r => {
        const padded = [...r];
        while (padded.length < colCount) padded.push('');
        return '| ' + padded.join(' | ') + ' |';
      };
      const header = padRow(rows[0]);
      const sep = '| ' + Array(colCount).fill('---').join(' | ') + ' |';
      const body = rows.slice(1).map(padRow);
      return '\n\n' + [header, sep, ...body].join('\n') + '\n\n';
    }

    function renderPre(preEl) {
      const codeEl = preEl.querySelector?.('code') || preEl;
      let lang = '';
      const cls = typeof codeEl.className === 'string' ? codeEl.className : '';
      const langMatch = cls.match(/language-([\w+#.-]+)/i);
      if (langMatch) lang = langMatch[1];
      // 擷取程式碼純文字並排除按鈕列
      const chunks = [];
      function collectCode(n) {
        if (!n) return;
        if (n.nodeType === Node.TEXT_NODE) { chunks.push(n.nodeValue || ''); return; }
        if (n.nodeType === Node.ELEMENT_NODE) {
          if (shouldSkipNode(n)) return;
          if (n.tagName === 'BR') { chunks.push('\n'); return; }
        }
        if (n.shadowRoot) for (const c of n.shadowRoot.childNodes || []) collectCode(c);
        for (const c of n.childNodes || []) collectCode(c);
      }
      collectCode(codeEl);
      const code = chunks.join('').replace(/^\n+|\n+$/g, '');
      if (!code) return '';
      const fence = code.includes('```') ? '~~~~' : '```';
      return '\n\n' + fence + lang + '\n' + code + '\n' + fence + '\n\n';
    }

    function renderList(listEl, ctx) {
      const ordered = listEl.tagName === 'OL';
      const depth = ctx.listDepth || 0;
      const indent = '  '.repeat(depth);
      let idx = Number(listEl.getAttribute?.('start')) || 1;
      const lines = [];
      for (const child of listEl.children || []) {
        if (child.tagName !== 'LI' || shouldSkipNode(child)) continue;
        const raw = renderChildren(child, {...ctx, listDepth: depth + 1}).trim();
        if (!raw) continue;
        const marker = ordered ? (idx++) + '. ' : '- ';
        const parts = raw.split('\n');
        lines.push(indent + marker + parts[0]);
        for (let i = 1; i < parts.length; i++) {
          lines.push(parts[i].trim() ? (parts[i].startsWith('  ') ? parts[i] : indent + '  ' + parts[i]) : '');
        }
      }
      if (!lines.length) return '';
      return (depth === 0 ? '\n\n' : '\n') + lines.join('\n') + (depth === 0 ? '\n\n' : '\n');
    }

    function renderNode(node, ctx) {
      if (!node) return '';
      if (node.nodeType === Node.TEXT_NODE) {
        const val = node.nodeValue || '';
        return val.replace(/\r/g, '').replace(/[ \t\n]+/g, ' ');
      }
      if (node.nodeType !== Node.ELEMENT_NODE && node.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) return '';
      if (node.nodeType === Node.ELEMENT_NODE) {
        if (shouldSkipNode(node)) return '';
        const tag = node.tagName;
        if (tag === 'BR') return ctx.inTableCell ? ' ' : '\n';
        if (tag === 'HR') return '\n\n---\n\n';
        if (tag === 'PRE') return renderPre(node);
        if (tag === 'TABLE') return renderTable(node);
        if (tag === 'UL' || tag === 'OL') return renderList(node, ctx);
        if (/^H[1-6]$/.test(tag)) {
          const level = Number(tag[1]);
          const inner = renderChildren(node, ctx).trim();
          return inner ? '\n\n' + '#'.repeat(level) + ' ' + inner + '\n\n' : '';
        }
        if (tag === 'BLOCKQUOTE') {
          const inner = renderChildren(node, ctx).trim();
          if (!inner) return '';
          return '\n\n' + inner.split('\n').map(l => '> ' + l).join('\n') + '\n\n';
        }
        if (tag === 'STRONG' || tag === 'B') {
          const inner = renderChildren(node, ctx).trim();
          return inner ? '**' + inner + '**' : '';
        }
        if (tag === 'EM' || tag === 'I') {
          const inner = renderChildren(node, ctx).trim();
          return inner ? '*' + inner + '*' : '';
        }
        if (tag === 'DEL' || tag === 'S') {
          const inner = renderChildren(node, ctx).trim();
          return inner ? '~~' + inner + '~~' : '';
        }
        if (tag === 'CODE') {
          const code = (node.textContent || '').replace(/\r?\n/g, ' ').trim();
          if (!code) return '';
          return code.includes('`') ? '`` ' + code + ' ``' : '`' + code + '`';
        }
        if (tag === 'A') {
          const href = node.getAttribute?.('href') || '';
          const inner = renderChildren(node, ctx).trim();
          if (/^https?:\/\//i.test(href)) {
            if (!inner || inner === href || inner.replace(/\/+$/, '') === href.replace(/\/+$/, '')) {
              return href;
            }
            return '[' + inner + '](' + href + ')';
          }
          return inner;
        }
        if (tag === 'IMG') {
          // 所有 data:/blob: 圖片、AI 平台私有生成圖、或大尺寸生成圖均由 captureAnswerImages() 以圖片卡片獨立回傳，
          // 絕不轉為 Markdown 塞進正文（避免超長 base64 或簽名網址變成亂碼）
          const src = (node.getAttribute?.('src') || node.currentSrc || '').trim();
          if (!/^https?:\/\//i.test(src)) return '';
          if (/(?:chatgpt\.com\/backend-api|oaiusercontent\.com|googleusercontent\.com|lh3\.google|claude\.ai\/api)/i.test(src)) return '';
          if (isImageBlurredPreview(node) || isLikelyGeneratedImage(node)) return '';
          const rect = node.getBoundingClientRect?.();
          const w = rect?.width || node.naturalWidth || 0;
          const h = rect?.height || node.naturalHeight || 0;
          if ((w > 0 && w < 40) && (h > 0 && h < 40)) return '';
          if (src.length > 400) return '';
          const alt = (node.getAttribute?.('alt') || '圖片').replace(/[\[\]\r\n]+/g, ' ').trim().slice(0, 60);
          return '\n\n![' + alt + '](' + src + ')\n\n';
        }
        if (tag === 'P') {
          const inner = renderChildren(node, ctx).trim();
          return inner ? '\n\n' + inner + '\n\n' : '';
        }
        if (tag === 'DIV' || tag === 'SECTION' || tag === 'ARTICLE' || tag === 'FIGURE' || tag === 'FIGCAPTION') {
          const inner = renderChildren(node, ctx);
          return inner.trim() ? '\n' + inner.trim() + '\n' : '';
        }
      }
      return renderChildren(node, ctx);
    }

    const raw = renderNode(rootEl, {listDepth: 0, inTableCell: false});
    return raw
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n[ \t]+(?![-*0-9> ])/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function stripPromptMarkup(s) {
    return String(s || '')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '$1')
      .replace(/[*_~`#>|\[\]()]+/g, '')
      .replace(/[\s\u200b]+/g, '');
  }

  function isResonancePromptText(str, promptNorm = '') {
    const t = String(str || '').trim();
    if (!t) return false;
    if (/^(?:〔共鳴回合\s|接續我們在《共鳴》的同一個討論|你是《共鳴》的平等討論參與者|請以繁體中文獨立回答以下問題|接續我們的對話，請以繁體中文獨立回答|討論紀錄：\s*(?:尚無其他意見)?$|尚無其他意見$|常駐知識庫與\s*MCP\s*資料|【常駐參考網址：|【MCP\s*(?:資源|工具結果)：|【附加(?:檔案|網站)：|專案背景：|決策備註：)/.test(t)) {
      return true;
    }
    if (t.includes('〔共鳴回合 ') ||
        t.includes('自你上次發言後的新進展：') ||
        t.includes('常駐知識庫與 MCP 資料（所有參與 AI 共享）：') ||
        t.includes('【常駐參考網址：') ||
        t.includes('【最新附加檔案正文：') ||
        t.includes('【AI 生成圖片接力】') ||
        t.includes('【AI 產出檔案接力】') ||
        t.includes('【AI 產出純文字檔附錄：') ||
        t.includes('【共鳴暫存站共享檔案')) {
      return true;
    }
    // 終極防呆：若候選文字（含移除自動連結 [url](url) 與 Markdown 符號後）完全屬於本回合提示詞子字串，
    // 100% 必為誤掃使用者氣泡內的段落碎片，絕非 AI 回答！
    if (promptNorm && typeof promptNorm === 'string') {
      const candNorm = normal(t);
      if (candNorm.length >= 6 && promptNorm.includes(candNorm)) {
        return true;
      }
      const promptPlain = stripPromptMarkup(promptNorm);
      const candPlain = stripPromptMarkup(t);
      if (candPlain.length >= 6 && promptPlain.includes(candPlain)) {
        return true;
      }
      const lines = t.split(/\r?\n/).map(stripPromptMarkup).filter(l => l.length >= 6);
      if (lines.length >= 2 && lines.every(l => promptPlain.includes(l))) {
        return true;
      }
    }
    return false;
  }

  function liftToUserTurn(anchor) {
    if (!anchor) return null;
    const lifted = anchor.closest?.('article[data-turn="user"], section[data-turn="user"], [data-testid^="conversation-turn"], [data-turn="user"], [data-message-author-role="user"], user-query, [data-testid="user-message"], article');
    if (lifted && !queryIn(lifted, '[data-message-author-role="assistant"], [data-turn="assistant"], [data-testid="assistant-message"], model-response').length) {
      return lifted;
    }
    return anchor;
  }

  function isUserTurnNode(el, userTurn) {
    if (!el) return true;
    if (userTurn && (el === userTurn || containsCrossingShadow(userTurn, el) || containsCrossingShadow(el, userTurn))) {
      return true;
    }
    if (el.matches?.('[data-turn="user"], [data-message-author-role="user"], user-query, [data-testid="user-message"]')) {
      return true;
    }
    if (el.closest?.('[data-turn="user"], [data-message-author-role="user"], user-query, [data-testid="user-message"]')) {
      return true;
    }
    if (queryIn(el, '[data-turn="user"], [data-message-author-role="user"], [data-testid="user-message"]').length > 0) {
      return true;
    }
    return false;
  }

  function isDisclaimerText(str) {
    const t = String(str || '').replace(/\s+/g, ' ').trim();
    if (!t) return false;
    // 單純只有頁尾免責聲明或系統提示（例如各大 AI 平台頁尾字樣），絕不可當成 AI 回答
    if (t.length <= 160 && /^(?:(?:ChatGPT|Gemini|Claude|Grok|DeepSeek|Perplexity|Copilot|Qwen|Kimi|Mistral|Le Chat)\s*(?:可能會出錯|可能会出错|可能會顯示不準確|可能会显示不准确|can make mistakes|is AI and can make mistakes|生成的內容|生成的内容)[\s\S]*|請查證重要資訊\.?|请核查重要信息\.?|Check important info\.?|內容由\s*AI\s*生成[\s\S]*|内容由\s*AI\s*生成[\s\S]*)$/i.test(t)) {
      return true;
    }
    return false;
  }

  function isFooterOrDisclaimer(el) {
    if (!el) return true;
    if (el.closest?.('footer, form, nav, header, aside')) return true;
    const txt = (el.innerText || el.textContent || '').trim();
    if (txt && isDisclaimerText(txt)) return true;
    return false;
  }

  function findAnswerContainer(answer) {
    if (!answer) return null;
    // 永遠先找最外層回合容器（ChatGPT 的 <article> 包含文字區與旁邊的圖片生成卡片；Gemini 的 <model-response> 包含正文與 generated-image）
    return answer.closest?.('article, [data-testid^="conversation-turn"], model-response') ||
      answer.closest?.('[data-turn="assistant"], [data-message-author-role="assistant"], .font-claude-response, [data-testid="assistant-message"]') ||
      answer;
  }

  function isImageBlurredPreview(img) {
    try {
      const style = typeof getComputedStyle === 'function' ? getComputedStyle(img) : null;
      if (!style) return false;
      if (style.filter && /blur\s*\(\s*[1-9]/i.test(style.filter)) return true;
      const op = parseFloat(style.opacity);
      if (Number.isFinite(op) && op < 0.45) return true;
    } catch {}
    return false;
  }

  function isImageGeneratingInScope(scope, hasComplete) {
    if (!scope || hasComplete) return false;
    try {
      if (queryIn(scope, '[aria-busy="true"]').some(visible)) return true;
      const raw = (scope.innerText || scope.textContent || '').trim();
      if (raw.length > 0 && raw.length <= 160 &&
          /(?:正在建立圖片|正在生成圖片|正在製作圖片|正在繪製|圖片生成中|Creating image|Generating image|Getting started)/i.test(raw)) {
        return true;
      }
    } catch {}
    return false;
  }

  function isLikelyGeneratedImage(img) {
    if (!img || !visible(img)) return false;
    const src = img.currentSrc || img.getAttribute?.('src') || '';
    if (!/^(?:https?:\/\/|blob:|data:image\/)/i.test(src)) return false;
    // 排除微小頭像、按鈕圖示與網站 logo
    const alt = (img.getAttribute?.('alt') || '').toLowerCase();
    if (/(?:avatar|profile|icon|logo|favicon|emoji)/i.test(alt)) return false;
    const rect = img.getBoundingClientRect?.() || {width: 0, height: 0};
    const rw = rect.width || 0;
    const rh = rect.height || 0;
    const nw = img.naturalWidth || 0;
    const nh = img.naturalHeight || 0;
    // 若尚未載完（naturalWidth === 0），若容器已佔有大面積仍視為生成中圖片
    if (img.complete && nw > 0 && nh > 0) {
      if (nw < 120 && nh < 120) return false;
      if (rw > 0 && rh > 0 && rw < 80 && rh < 80) return false;
      return true;
    }
    return rw >= 120 && rh >= 120;
  }

  function collectAnswerMedia(answer) {
    const scope = findAnswerContainer(answer);
    if (!scope || isFooterOrDisclaimer(scope)) return {images: [], pendingCount: 0, signature: ''};
    const seen = new Set();
    const images = [];
    let pendingCount = 0;

    // 1. 掃描整個回覆容器（含 .markdown 外的圖片卡片與 Shadow DOM）
    const imgNodes = queryIn(scope, 'img');
    for (const img of imgNodes) {
      if (!isLikelyGeneratedImage(img)) continue;
      const src = img.currentSrc || img.getAttribute?.('src') || '';
      if (!src) continue;
      if (!img.complete || !(img.naturalWidth > 0)) {
        pendingCount++;
        continue;
      }
      // 跳過 ChatGPT 生成圖底層的光暈模糊複本（filter: blur）或低透明度載入預覽
      if (isImageBlurredPreview(img)) {
        continue;
      }
      if (seen.has(src)) continue;
      seen.add(src);
      images.push({
        kind: 'img',
        node: img,
        src,
        alt: (img.getAttribute?.('alt') || '').trim().slice(0, 80),
        w: img.naturalWidth || 0,
        h: img.naturalHeight || 0
      });
    }

    // 2. 掃描大尺寸 canvas（部分 AI 畫布輸出）
    const canvasNodes = queryIn(scope, 'canvas');
    for (const cv of canvasNodes) {
      if (!visible(cv)) continue;
      const rect = cv.getBoundingClientRect?.() || {width: 0, height: 0};
      if ((cv.width || 0) >= 160 && (cv.height || 0) >= 160 && rect.width >= 120 && rect.height >= 120) {
        const key = 'canvas:' + cv.width + 'x' + cv.height + ':' + images.length;
        images.push({kind: 'canvas', node: cv, src: key, alt: 'AI 生成畫布', w: cv.width, h: cv.height});
      }
    }

    // 最多取 4 張（依面積由大到小保留最高畫質的主生成圖）
    const top = images
      .sort((a, b) => (b.w * b.h) - (a.w * a.h))
      .slice(0, 4);
    const signature = top.map(i => i.src + '@' + i.w + 'x' + i.h).join('|');
    return {images: top, pendingCount, signature};
  }

  async function blobToSizedDataUrls(blob, maxSide = 1440, thumbSide = 420) {
    const drawToDataUrl = (source, sw, sh, limit, quality) => {
      const ratio = Math.min(1, limit / Math.max(sw || 1, sh || 1));
      const w = Math.max(1, Math.round(sw * ratio));
      const h = Math.max(1, Math.round(sh * ratio));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(source, 0, 0, w, h);
      let out = canvas.toDataURL('image/webp', quality);
      if (!out.startsWith('data:image/webp')) out = canvas.toDataURL('image/jpeg', quality);
      return out;
    };
    if (typeof createImageBitmap === 'function') {
      const bmp = await createImageBitmap(blob);
      try {
        const dataUrl = drawToDataUrl(bmp, bmp.width, bmp.height, maxSide, 0.88);
        const thumbUrl = drawToDataUrl(bmp, bmp.width, bmp.height, thumbSide, 0.78);
        return {dataUrl, thumbUrl, type: dataUrl.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg'};
      } finally {
        bmp.close?.();
      }
    }
    // 備援：FileReader 直接讀出
    const raw = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(Error('讀取圖片失敗'));
      reader.readAsDataURL(blob);
    });
    return {dataUrl: raw, thumbUrl: raw, type: blob.type || 'image/png'};
  }

  async function captureAnswerImages(answer) {
    const media = collectAnswerMedia(answer);
    const captured = [];
    for (let idx = 0; idx < media.images.length; idx++) {
      const item = media.images[idx];
      const baseName = 'ai-image-' + (idx + 1) + '.webp';
      if (item.kind === 'canvas') {
        try {
          const dataUrl = item.node.toDataURL('image/webp', 0.88);
          captured.push({name: baseName, type: 'image/webp', dataUrl, thumbUrl: dataUrl, alt: item.alt});
        } catch {}
        continue;
      }
      // 策略 1：先嘗試直接由 DOM img 繪製（適用 data: / blob: / 同源圖）
      let ok = false;
      try {
        const img = item.node;
        const sw = img.naturalWidth || item.w;
        const sh = img.naturalHeight || item.h;
        const draw = (limit, q) => {
          const ratio = Math.min(1, limit / Math.max(sw || 1, sh || 1));
          const cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(sw * ratio));
          cv.height = Math.max(1, Math.round(sh * ratio));
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          let u = cv.toDataURL('image/webp', q);
          if (!u.startsWith('data:image/webp')) u = cv.toDataURL('image/jpeg', q);
          return u;
        };
        const dataUrl = draw(1440, 0.88);
        const thumbUrl = draw(420, 0.78);
        if (dataUrl && dataUrl.length > 64) {
          captured.push({
            name: baseName,
            type: dataUrl.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg',
            dataUrl,
            thumbUrl,
            alt: item.alt,
            sourceUrl: item.src
          });
          ok = true;
        }
      } catch {}
      if (ok) continue;

      // 策略 2：若跨域 tainted canvas，在頁內以含憑證 fetch 下載再轉 WebP
      try {
        const res = await fetch(item.src, {credentials: 'include'});
        if (res.ok) {
          const blob = await res.blob();
          if (blob && blob.size > 0) {
            const sized = await blobToSizedDataUrls(blob, 1440, 420);
            if (sized.dataUrl && sized.dataUrl.length > 64) {
              captured.push({
                name: baseName,
                type: sized.type,
                dataUrl: sized.dataUrl,
                thumbUrl: sized.thumbUrl,
                alt: item.alt,
                sourceUrl: item.src
              });
              ok = true;
            }
          }
        }
      } catch {}
      if (ok) continue;

      // 策略 3：頁內受 CORS/CSP 限制時，交由背景 Service Worker 抓取
      if (/^https?:\/\//i.test(item.src)) {
        captured.push({
          name: baseName,
          alt: item.alt,
          sourceUrl: item.src,
          needsWorkerFetch: true
        });
      }
    }
    return {images: captured};
  }

  const DELIVERABLE_FILE_EXT_RE = /\.(txt|md|markdown|csv|tsv|json|xml|yaml|yml|html|htm|css|js|mjs|cjs|ts|tsx|jsx|py|rpy|lua|sql|sh|bat|ps1|ini|toml|log|srt|svg|rtf|pdf|docx|doc|xlsx|xls|pptx|ppt|zip|tar|gz|epub|ics|odt|ods|odp)$/i;
  const TEXT_LIKE_FILE_EXT_RE = /\.(txt|md|markdown|csv|tsv|json|xml|yaml|yml|html|htm|css|js|mjs|cjs|ts|tsx|jsx|py|rpy|lua|sql|sh|bat|ps1|ini|toml|log|srt|svg|rtf)$/i;
  const STRICT_TEXT_EXT_RE = /\.(txt|md|markdown|csv|tsv|json|xml|yaml|yml|html|htm|css|js|mjs|cjs|ts|tsx|jsx|py|rpy|lua|sql|sh|bat|ps1|ini|toml|log|srt|rtf)$/i;

  function isTextLikeFileMeta(name, mime) {
    const t = String(mime || '').toLowerCase();
    // 若明確標示為圖片、影音或壓縮／PDF 二進位檔，絕不可因檔名是 .txt 就誤判為文字檔
    if (/^(?:image|audio|video)\//i.test(t) && !t.includes('svg')) return false;
    if (/application\/(?:pdf|zip|gzip|x-tar|octet-stream-binary|vnd\.)/i.test(t)) return false;
    if (t.startsWith('text/') || t.includes('json') || t.includes('xml') || t.includes('javascript') || t.includes('yaml') || t.includes('csv')) {
      return true;
    }
    return TEXT_LIKE_FILE_EXT_RE.test(String(name || '').trim());
  }

  function sniffMagicMimeInPage(bytes) {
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

  function bytesHexHeadInPage(bytes, len = 8) {
    if (!bytes || !bytes.length) return '';
    let hex = '';
    const n = Math.min(len, bytes.length);
    for (let i = 0; i < n; i++) hex += bytes[i].toString(16).padStart(2, '0');
    return hex;
  }

  function normalizedTextMimeInPage(name, rawMime) {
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

  async function validateFileBlobInPage(name, rawMime, blob) {
    if (!blob || blob.size <= 0) return {ok: false, reason: 'empty'};
    const headBuf = await blob.slice(0, 2048).arrayBuffer();
    const bytes = new Uint8Array(headBuf);
    const sniffed = sniffMagicMimeInPage(bytes);
    const headHex = bytesHexHeadInPage(bytes, 8);
    const mime = String(rawMime || blob.type || 'application/octet-stream').split(';')[0].trim().toLowerCase();
    const wantsText = STRICT_TEXT_EXT_RE.test(String(name || '').trim());
    if (/^text\/html/i.test(mime) && !/\.html?$/i.test(name || '')) {
      return {ok: false, reason: 'html-not-file:sz=' + blob.size + ':hex=' + headHex};
    }
    if (wantsText) {
      if ((/^image\/|^audio\/|^video\//i.test(mime) && !mime.includes('svg')) ||
          (sniffed && (/^image\//.test(sniffed) || sniffed === 'application/pdf' || sniffed === 'application/zip' || sniffed === 'application/gzip'))) {
        return {ok: false, reason: 'mime-mismatch:' + (sniffed || mime) + ':sz=' + blob.size + ':hex=' + headHex};
      }
      const hasUtf16Bom = bytes.length >= 2 && ((bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0xfe && bytes[1] === 0xff));
      if (!hasUtf16Bom) {
        for (let i = 0; i < bytes.length; i++) {
          if (bytes[i] === 0x00) {
            return {ok: false, reason: 'binary-nul-in-text:sz=' + blob.size + ':hex=' + headHex};
          }
        }
      }
      return {ok: true, mime: normalizedTextMimeInPage(name, mime), headHex, isText: true};
    }
    if (/\.pdf$/i.test(name || '') && /^image\//i.test(sniffed || mime)) {
      return {ok: false, reason: 'pdf-got-image:' + (sniffed || mime)};
    }
    return {ok: true, mime: sniffed || mime || 'application/octet-stream', headHex, isText: isTextLikeFileMeta(name, sniffed || mime)};
  }

  function sanitizeFilename(raw, fallback = 'ai-file.txt') {
    const clean = String(raw || '')
      .replace(/[\\/:*?"<>|\r\n]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 110);
    return clean || fallback;
  }

  function inferFileName(href, downloadAttr, labelText, idx) {
    const fb = 'ai-file-' + (idx + 1) + '.txt';
    if (downloadAttr && downloadAttr.trim()) return sanitizeFilename(downloadAttr, fb);
    const rawHref = String(href || '').trim();
    if (/^sandbox:/i.test(rawHref)) {
      const seg = rawHref.split('/').pop()?.split('?')[0] || '';
      try { const dec = decodeURIComponent(seg); if (dec) return sanitizeFilename(dec, fb); } catch { if (seg) return sanitizeFilename(seg, fb); }
    }
    try {
      const u = new URL(rawHref, location.href);
      const qName = u.searchParams.get('filename') || u.searchParams.get('name') || u.searchParams.get('file');
      if (qName) return sanitizeFilename(qName, fb);
      const seg = u.pathname.split('/').pop() || '';
      const dec = decodeURIComponent(seg);
      if (DELIVERABLE_FILE_EXT_RE.test(dec)) return sanitizeFilename(dec, fb);
    } catch {}
    const lbl = String(labelText || '').trim();
    if (lbl && lbl.length <= 120 && DELIVERABLE_FILE_EXT_RE.test(lbl)) {
      return sanitizeFilename(lbl, fb);
    }
    const extMatch = lbl.match(/[\w\u4e00-\u9fff()._-]+\.(?:txt|md|csv|tsv|json|xml|yaml|yml|html|css|js|ts|py|sql|pdf|docx|doc|xlsx|xls|pptx|ppt|zip|rtf|srt|svg|epub)/i);
    if (extMatch) return sanitizeFilename(extMatch[0], fb);
    return fb;
  }

  function isPlatformFileUrl(href, hasDownloadAttr, labelText) {
    const raw = String(href || '').trim();
    if (!raw) return false;
    if (/^sandbox:/i.test(raw)) return true;
    if (/^blob:/i.test(raw)) return true;
    if (/^data:/i.test(raw)) {
      // 略過內嵌點陣圖（已由圖片擷取處理），保留檔案與 SVG
      return !/^data:image\/(?!svg)/i.test(raw);
    }
    if (!/^https?:\/\//i.test(raw)) return false;
    if (hasDownloadAttr) return true;
    // 明確 AI 平台檔案下載端點（排除一般外部引用連結）
    if (/(?:files\.oaiusercontent\.com|oaiusercontent\.com\/files|chatgpt\.com\/backend-api\/(?:estuary\/content|files\/|conversation\/[^/]+\/interpreter\/download)|claude\.ai\/api\/[^?#]*\/(?:files|download)|response-content-disposition=attachment)/i.test(raw)) {
      // 若網址看起來純粹是圖片且無非圖片檔名，交給圖片擷取處理
      if (/\.(?:png|jpe?g|webp|gif)(?:[?#]|$)/i.test(raw) && !DELIVERABLE_FILE_EXT_RE.test(labelText || '')) {
        return false;
      }
      return true;
    }
    if (/googleusercontent\.com/i.test(raw) && (DELIVERABLE_FILE_EXT_RE.test(raw) || DELIVERABLE_FILE_EXT_RE.test(labelText || ''))) {
      return true;
    }
    return false;
  }

  const EXACT_FILENAME_RE = /^[^/\\:*?"<>|\r\n]{1,115}\.(?:txt|md|markdown|csv|tsv|json|xml|yaml|yml|html|htm|css|js|mjs|cjs|ts|tsx|jsx|py|rpy|lua|sql|sh|bat|ps1|ini|toml|log|srt|svg|rtf|pdf|docx|doc|xlsx|xls|pptx|ppt|zip|tar|gz|epub|ics|odt|ods|odp)$/i;

  function extractChipFilename(rawText) {
    const lines = String(rawText || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    for (const line of lines.slice(0, 3)) {
      if (line.length >= 4 && line.length <= 130 && EXACT_FILENAME_RE.test(line)) {
        return sanitizeFilename(line, '');
      }
    }
    return '';
  }

  function collectAnswerFiles(answer) {
    const scope = findAnswerContainer(answer) || answer;
    if (!scope) return {files: [], signature: ''};
    const scopes = [scope];
    // Claude 側邊 Artifact 面板若有可下載連結或檔案內容，一併納入掃描
    if (host === 'claude.ai') {
      const artifactPanels = query('[data-testid*="artifact" i], [class*="artifact-panel" i], [class*="ArtifactPanel" i]').filter(visible);
      for (const p of artifactPanels) {
        if (!scopes.includes(p)) scopes.push(p);
      }
    }
    const found = [];
    const seen = new Set();
    const seenNames = new Set();
    const msgIdFallback = (scope.closest?.('[data-message-id]') || queryIn(scope, '[data-message-id]').at(-1))?.getAttribute?.('data-message-id') || '';

    // 階段 1：掃描標準下載連結 <a href> / <a download>
    for (const sc of scopes) {
      const anchors = queryIn(sc, 'a[href], a[download]').filter(visible);
      for (const a of anchors) {
        const href = (a.getAttribute?.('href') || a.href || '').trim();
        const dlAttr = a.getAttribute?.('download');
        const hasDownloadAttr = dlAttr !== null && dlAttr !== undefined;
        const label = (a.innerText || a.textContent || a.getAttribute?.('aria-label') || a.getAttribute?.('title') || '').trim();
        if (!isPlatformFileUrl(href, hasDownloadAttr, label)) continue;
        // 避免抓到原本在回答內的圖片燈箱連結（若連結內只有大圖且非明確下載檔）
        if (!hasDownloadAttr && !/^sandbox:/i.test(href) && queryIn(a, 'img').length > 0 && !DELIVERABLE_FILE_EXT_RE.test(label)) {
          continue;
        }
        const name = inferFileName(href, dlAttr || '', label, found.length);
        const key = (href.startsWith('data:') ? href.slice(0, 96) : href) + '|' + name;
        if (seen.has(key)) continue;
        seen.add(key);
        seenNames.add(name.toLowerCase());
        const msgIdHolder = a.closest?.('[data-message-id]') || scope.closest?.('[data-message-id]') || queryIn(scope, '[data-message-id]').at(-1);
        found.push({
          kind: /^sandbox:/i.test(href) ? 'sandbox' : 'link',
          href,
          sandboxPath: /^sandbox:/i.test(href) ? href.replace(/^sandbox:/i, '') : '',
          messageId: msgIdHolder?.getAttribute?.('data-message-id') || msgIdFallback,
          name,
          label
        });
        if (found.length >= 4) break;
      }
      if (found.length >= 4) break;
    }

    const hasLargeImageInside = node => {
      if (!node) return false;
      const imgs = queryIn(node, 'img');
      for (const img of imgs) {
        const rect = img.getBoundingClientRect?.() || {width: 0, height: 0};
        if ((rect.width || 0) >= 64 || (rect.height || 0) >= 64 || (img.naturalWidth || 0) >= 120 || (img.naturalHeight || 0) >= 120) {
          return true;
        }
      }
      return false;
    };

    // 階段 2：掃描 ChatGPT / Claude / Gemini 的檔案下載卡片按鈕（如 ChatGPT 新版以 <button> 或 <a> 無 href 呈現檔名卡片）
    if (found.length < 4) {
      const chipSelector = host === 'chatgpt.com'
        ? 'button, [role="button"], a, [data-testid*="file" i], [data-testid*="attachment" i], [class*="file" i]'
        : 'button, [role="button"], [data-testid*="file" i], [data-testid*="download" i]';
      for (const sc of scopes) {
        const chips = queryIn(sc, chipSelector).filter(el => visible(el) && !el.closest?.('pre, code'));
        for (const chip of chips) {
          if (hasLargeImageInside(chip)) continue;
          const rawText = (chip.innerText || chip.textContent || chip.getAttribute?.('aria-label') || chip.getAttribute?.('title') || '').trim();
          if (!rawText || rawText.length > 220) continue;
          const fname = extractChipFilename(rawText);
          if (!fname || seenNames.has(fname.toLowerCase())) continue;
          // 非 ChatGPT（特別是 Gemini / Claude）須具備明確下載／附件特徵，避免正文中提及檔名的按鈕或參考元素觸發假陽性
          if (host !== 'chatgpt.com') {
            const attrHint = [
              chip.getAttribute?.('download') ?? '',
              chip.getAttribute?.('aria-label') || '',
              chip.getAttribute?.('title') || '',
              chip.getAttribute?.('data-testid') || '',
              typeof chip.className === 'string' ? chip.className : ''
            ].join(' ');
            const looksLikeDownloadChip = chip.hasAttribute?.('download') ||
              /(?:download|下載|下载|export|匯出|attachment|artifact|file-chip|file-card|deliverable)/i.test(attrHint);
            if (!looksLikeDownloadChip || chip.closest?.('p, li, blockquote')) continue;
          }
          seenNames.add(fname.toLowerCase());
          const msgIdHolder = chip.closest?.('[data-message-id]') || scope.closest?.('[data-message-id]') || queryIn(scope, '[data-message-id]').at(-1);
          found.push({
            kind: host === 'chatgpt.com' ? 'chatgpt-chip' : 'chip',
            href: '',
            sandboxPath: host === 'chatgpt.com' ? ('/mnt/data/' + fname) : '',
            messageId: msgIdHolder?.getAttribute?.('data-message-id') || msgIdFallback,
            name: fname,
            label: rawText.slice(0, 120)
          });
          if (found.length >= 4) break;
        }
        if (found.length >= 4) break;
      }
    }

    // 階段 3：ChatGPT 有時把檔案卡渲染成純文字檔名行（無 button 標籤），檢查回答內的獨立檔名葉節點
    if (host === 'chatgpt.com' && found.length < 4) {
      const leaves = queryIn(scope, 'span, div, p').filter(el =>
        visible(el) && el.children.length === 0 && !el.closest?.('pre, code, table')
      );
      for (const el of leaves) {
        const fname = extractChipFilename(el.textContent || '');
        if (!fname || seenNames.has(fname.toLowerCase())) continue;
        // 避免把純文字回覆段落內單獨提到的檔名（非按鈕且非檔案卡）誤認
        const inBtn = Boolean(el.closest?.('a, button, [role="button"], [data-testid*="file" i], [data-testid*="attachment" i]'));
        if (!inBtn && el.closest?.('li, blockquote')) continue;
        seenNames.add(fname.toLowerCase());
        const msgIdHolder = el.closest?.('[data-message-id]') || scope.closest?.('[data-message-id]') || queryIn(scope, '[data-message-id]').at(-1);
        found.push({
          kind: 'chatgpt-chip',
          href: '',
          sandboxPath: '/mnt/data/' + fname,
          messageId: msgIdHolder?.getAttribute?.('data-message-id') || msgIdFallback,
          name: fname,
          label: fname
        });
        if (found.length >= 4) break;
      }
    }

    // 階段 4：Claude 側邊 Artifact 面板文字檔案擷取（若沒有直接下載連結但看得到檔名與內容）
    if (host === 'claude.ai' && found.length < 4) {
      for (const sc of scopes.slice(1)) {
        const headText = (sc.querySelector?.('h1, h2, h3, [data-testid*="title" i], header')?.textContent || '').trim();
        const fname = extractChipFilename(headText);
        if (!fname || seenNames.has(fname.toLowerCase())) continue;
        const contentNode = sc.querySelector?.('pre code, pre, textarea, .standard-markdown, .prose');
        const bodyText = (contentNode?.textContent || '').trim();
        if (bodyText.length >= 10) {
          seenNames.add(fname.toLowerCase());
          found.push({
            kind: 'artifact-text',
            href: '',
            sandboxPath: '',
            messageId: '',
            name: fname,
            label: fname,
            inlineText: bodyText.slice(0, 250000)
          });
        }
      }
    }

    // 階段 4b：ChatGPT 檔案檢視器／Canvas 面板（[data-testid="viewer-header"]）文字擷取
    if (host === 'chatgpt.com' && found.length < 4) {
      const viewerHeaders = query('[data-testid="viewer-header"]').filter(visible);
      for (const vh of viewerHeaders) {
        const headerText = (vh.innerText || vh.textContent || '').trim();
        const fname = extractChipFilename(headerText);
        if (!fname) continue;
        const panel = vh.closest?.('[role="tabpanel"], [role="dialog"], section, aside') || vh.parentElement;
        if (!panel) continue;
        const bodyEl = panel.querySelector?.('pre code, pre, textarea, [role="textbox"], .cm-content, .monaco-editor, .markdown, .prose');
        const bodyText = (bodyEl?.innerText || bodyEl?.textContent || '').trim();
        if (bodyText.length >= 10 && STRICT_TEXT_EXT_RE.test(fname)) {
          const existingIdx = found.findIndex(x => x.name.toLowerCase() === fname.toLowerCase());
          const entry = {
            kind: 'artifact-text',
            href: '',
            sandboxPath: '',
            messageId: '',
            name: fname,
            label: fname,
            inlineText: bodyText.slice(0, 250000)
          };
          if (existingIdx >= 0) found[existingIdx] = entry;
          else {
            seenNames.add(fname.toLowerCase());
            found.push(entry);
          }
        }
      }
    }

    const signature = found.map(f => f.name + '@' + (f.href ? (f.href.startsWith('data:') ? f.href.length : f.href) : f.kind)).join('|');
    return {files: found, signature};
  }

  function collectAnswerFilesFromTargets(targets) {
    const all = [];
    const seen = new Set();
    for (const t of targets || []) {
      const info = collectAnswerFiles(t);
      for (const f of info.files) {
        const key = (f.href ? (f.href.startsWith('data:') ? f.href.slice(0, 96) : f.href) : f.kind) + '|' + f.name.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        all.push(f);
        if (all.length >= 4) break;
      }
      if (all.length >= 4) break;
    }
    const signature = all.map(f => f.name + '@' + (f.href ? (f.href.startsWith('data:') ? f.href.length : f.href) : f.kind)).join('|');
    return {files: all, signature};
  }

  function parseCdFilename(cdHeader) {
    const h = String(cdHeader || '');
    const utf8 = h.match(/filename\*\s*=\s*UTF-8''([^;\r\n]+)/i);
    if (utf8) {
      try { return sanitizeFilename(decodeURIComponent(utf8[1].trim()), ''); } catch {}
    }
    const plain = h.match(/filename\s*=\s*"?([^";\r\n]+)"?/i);
    if (plain) return sanitizeFilename(plain[1].trim(), '');
    return '';
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(Error('讀取檔案失敗'));
      reader.readAsDataURL(blob);
    });
  }

  async function getChatGptAuthToken() {
    if (host !== 'chatgpt.com') return '';
    try {
      const ses = await fetch('/api/auth/session', {credentials: 'include'});
      if (ses.ok) {
        const j = await ses.json().catch(() => null);
        if (j?.accessToken) return j.accessToken;
      }
    } catch {}
    return '';
  }

  function findAnyHttpUrlInObj(obj, depth = 0) {
    if (!obj || depth > 5) return '';
    if (typeof obj === 'string') {
      if (/^https?:\/\//i.test(obj) && !/^https?:\/\/chatgpt\.com\/c\//i.test(obj)) return obj;
      return '';
    }
    if (Array.isArray(obj)) {
      for (const it of obj) {
        const hit = findAnyHttpUrlInObj(it, depth + 1);
        if (hit) return hit;
      }
      return '';
    }
    if (typeof obj === 'object') {
      for (const k of ['download_url', 'downloadUrl', 'signed_url', 'signedUrl', 'file_url', 'fileUrl', 'url', 'href']) {
        if (typeof obj[k] === 'string' && /^https?:\/\//i.test(obj[k])) return obj[k];
      }
      for (const v of Object.values(obj)) {
        const hit = findAnyHttpUrlInObj(v, depth + 1);
        if (hit) return hit;
      }
    }
    return '';
  }

  async function resolveChatGptSandboxResource(sandboxPath, messageId, fallbackName = 'ai-file.txt', token = '', convIdOverride = '', debugLog = null) {
    if (host !== 'chatgpt.com' || !sandboxPath) return null;
    const convMatch = (location.pathname || '').match(/\/c\/([^/?#]+)/);
    const convId = convIdOverride || (convMatch ? convMatch[1] : '');
    if (!convId) {
      debugLog?.push('sandbox:no-convId');
      return null;
    }
    const authToken = token || await getChatGptAuthToken();
    const headers = authToken ? {Authorization: 'Bearer ' + authToken} : {};
    const pathsToTry = [sandboxPath];
    if (!sandboxPath.startsWith('/mnt/data/')) {
      pathsToTry.push('/mnt/data/' + sandboxPath.replace(/^\/+/, ''));
    }
    const MAX_FILE_BYTES = 6 * 1024 * 1024;
    for (const sp of pathsToTry) {
      const qs = new URLSearchParams();
      if (messageId) qs.set('message_id', messageId);
      qs.set('sandbox_path', sp);
      const endpoint = '/backend-api/conversation/' + encodeURIComponent(convId) + '/interpreter/download?' + qs.toString();
      try {
        const res = await fetch(endpoint, {credentials: 'include', headers});
        if (res.ok) {
          const cd = res.headers.get('content-disposition') || '';
          const ct = (res.headers.get('content-type') || '').toLowerCase();
          const isAttachment = /attachment|filename/i.test(cd);
          // 情境 A：伺服器直接串流回傳檔案本身（非 JSON 或帶有 Content-Disposition 下載標頭）
          if (isAttachment || !ct.includes('json')) {
            const blob = await res.blob();
            if (blob && blob.size > 0 && blob.size <= MAX_FILE_BYTES) {
              const cdName = parseCdFilename(cd);
              const finalName = cdName || fallbackName;
              const rawMime = blob.type || ct.split(';')[0]?.trim() || 'application/octet-stream';
              const chk = await validateFileBlobInPage(finalName, rawMime, blob);
              if (!chk.ok) {
                debugLog?.push('reject-interpreter:' + chk.reason);
                continue;
              }
              const mime = chk.mime;
              const dataUrl = await blobToDataUrl(blob);
              let textContent = '';
              if (chk.isText && blob.size <= 1024 * 1024) {
                try { textContent = (await blob.text()).slice(0, 40000); } catch {}
              }
              if (dataUrl && dataUrl.startsWith('data:')) {
                debugLog?.push('interpreter-direct-ok:' + blob.size + ':hex=' + chk.headHex);
                return {directFile: {name: finalName, type: mime, size: blob.size, dataUrl, textContent}};
              }
            }
            debugLog?.push('interpreter-nonjson-empty:' + ct.slice(0, 30));
            continue;
          }
          // 情境 B：伺服器回傳 JSON（含 download_url / signed_url / file_id 等欄位）
          const rawText = await res.text();
          let data = null;
          try { data = JSON.parse(rawText); } catch {}
          if (data && typeof data === 'object') {
            const url = findAnyHttpUrlInObj(data);
            if (url) {
              debugLog?.push('interpreter-url-ok');
              return {url};
            }
            if (typeof data.file_id === 'string' && data.file_id) {
              return {fileId: data.file_id, containerId: data.container_id || ''};
            }
            if (/\.json$/i.test(fallbackName) && !('status' in data) && !('detail' in data) && !('error' in data)) {
              const blob = new Blob([rawText], {type: 'application/json;charset=utf-8'});
              const dataUrl = await blobToDataUrl(blob);
              return {directFile: {name: fallbackName, type: 'application/json;charset=utf-8', size: blob.size, dataUrl, textContent: rawText.slice(0, 40000)}};
            }
            debugLog?.push('interpreter-json:' + rawText.replace(/\s+/g, ' ').slice(0, 140));
            if (data.error_code === 'ace_pod_expired' || /expired/i.test(String(data.error_code || ''))) {
              return {expired: true};
            }
          } else if (rawText.length > 0 && rawText.length <= MAX_FILE_BYTES) {
            const blob = new Blob([rawText], {type: 'text/plain;charset=utf-8'});
            const dataUrl = await blobToDataUrl(blob);
            debugLog?.push('interpreter-text-ok:' + blob.size);
            return {directFile: {name: fallbackName, type: 'text/plain;charset=utf-8', size: blob.size, dataUrl, textContent: rawText.slice(0, 40000)}};
          }
        } else {
          debugLog?.push('interpreter-' + res.status + ':' + sp);
        }
      } catch (e) {
        debugLog?.push('interpreter-err:' + (e?.message || 'fail'));
      }
    }
    return null;
  }

  async function resolveChatGptContainerFile(containerId, fileId, fallbackName, token = '', convId = '', debugLog = null) {
    if (host !== 'chatgpt.com' || (!containerId && !fileId)) return null;
    const authToken = token || await getChatGptAuthToken();
    const headers = authToken ? {Authorization: 'Bearer ' + authToken} : {};
    const endpoints = [];
    if (containerId && fileId) {
      endpoints.push('/backend-api/containers/' + encodeURIComponent(containerId) + '/files/' + encodeURIComponent(fileId) + '/content');
    }
    if (fileId) {
      const cleanId = String(fileId).replace(/^(?:file-service|sediment):\/\//i, '').trim();
      endpoints.push('/backend-api/estuary/content?id=' + encodeURIComponent(cleanId));
      endpoints.push('/backend-api/files/download/' + encodeURIComponent(cleanId) + (convId ? ('?conversation_id=' + encodeURIComponent(convId) + '&inline=false') : '?inline=false'));
    }
    const MAX_FILE_BYTES = 6 * 1024 * 1024;
    for (const ep of endpoints) {
      try {
        const res = await fetch(ep, {credentials: 'include', headers});
        if (!res.ok) {
          debugLog?.push('cntr-' + res.status + ':' + ep.split('?')[0].slice(-24));
          continue;
        }
        const cd = res.headers.get('content-disposition') || '';
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (/attachment|filename/i.test(cd) || !ct.includes('json')) {
          const blob = await res.blob();
          if (blob && blob.size > 0 && blob.size <= MAX_FILE_BYTES) {
            const finalName = parseCdFilename(cd) || fallbackName;
            const rawMime = blob.type || ct.split(';')[0]?.trim() || 'application/octet-stream';
            const chk = await validateFileBlobInPage(finalName, rawMime, blob);
            if (!chk.ok) {
              debugLog?.push('reject-cntr:' + chk.reason);
              continue;
            }
            const mime = chk.mime;
            const dataUrl = await blobToDataUrl(blob);
            let textContent = '';
            if (chk.isText && blob.size <= 1024 * 1024) {
              try { textContent = (await blob.text()).slice(0, 40000); } catch {}
            }
            if (dataUrl && dataUrl.startsWith('data:')) {
              debugLog?.push('cntr-direct-ok:' + blob.size + ':hex=' + chk.headHex);
              return {directFile: {name: finalName, type: mime, size: blob.size, dataUrl, textContent}};
            }
          }
          continue;
        }
        const data = await res.json().catch(() => null);
        const url = findAnyHttpUrlInObj(data);
        if (url) {
          debugLog?.push('cntr-url-ok');
          return {url};
        }
      } catch {}
    }
    return null;
  }

  async function resolveChatGptFileIdUrl(fileId, convId, token = '', debugLog = null) {
    if (host !== 'chatgpt.com' || !fileId) return '';
    const cleanId = String(fileId).replace(/^(?:file-service|sediment):\/\//i, '').trim();
    if (!cleanId) return '';
    const authToken = token || await getChatGptAuthToken();
    const headers = authToken ? {Authorization: 'Bearer ' + authToken} : {};
    const endpoints = [
      '/backend-api/files/download/' + encodeURIComponent(cleanId) + (convId ? ('?conversation_id=' + encodeURIComponent(convId) + '&inline=false') : '?inline=false'),
      '/backend-api/files/' + encodeURIComponent(cleanId) + '/download'
    ];
    for (const ep of endpoints) {
      try {
        const res = await fetch(ep, {credentials: 'include', headers});
        if (res.ok) {
          const data = await res.json().catch(() => null);
          const url = data?.download_url || data?.url || '';
          if (url) return url;
        } else {
          debugLog?.push('file-dl-' + res.status + ':' + cleanId.slice(0, 16));
        }
      } catch {}
    }
    return '/backend-api/estuary/content?id=' + encodeURIComponent(cleanId);
  }

  async function discoverChatGptTurnDeliverables(jobId, wantedNames, debugLog = null) {
    if (host !== 'chatgpt.com') return {entries: [], token: '', convId: ''};
    const convMatch = (location.pathname || '').match(/\/c\/([^/?#]+)/);
    const convId = convMatch ? convMatch[1] : '';
    if (!convId) {
      debugLog?.push('conv:no-id');
      return {entries: [], token: '', convId: ''};
    }
    const token = await getChatGptAuthToken();
    const headers = token ? {Authorization: 'Bearer ' + token} : {};
    let conv = null;
    try {
      const res = await fetch('/backend-api/conversation/' + encodeURIComponent(convId), {
        credentials: 'include',
        headers
      });
      if (!res.ok) {
        debugLog?.push('conv-api-' + res.status);
        return {entries: [], token, convId};
      }
      conv = await res.json().catch(() => null);
    } catch (e) {
      debugLog?.push('conv-api-err:' + (e?.message || 'fail'));
      return {entries: [], token, convId};
    }
    const mapping = conv?.mapping;
    if (!mapping || typeof mapping !== 'object') return {entries: [], token, convId};

    // 找到本回合（含 jobId）的使用者節點，再往其所有後代（assistant / tool / code interpreter）尋找真實檔案指標
    let userNodeId = '';
    const allNodes = Object.values(mapping);
    if (jobId) {
      for (const n of allNodes) {
        const msg = n?.message;
        if (msg?.author?.role === 'user') {
          const joined = JSON.stringify(msg.content || '');
          if (joined.includes(jobId)) { userNodeId = n.id; break; }
        }
      }
    }
    if (!userNodeId) {
      // 備援：取最後一則 user 訊息
      const userNodes = allNodes
        .filter(n => n?.message?.author?.role === 'user')
        .sort((a, b) => (a.message?.create_time || 0) - (b.message?.create_time || 0));
      userNodeId = userNodes.at(-1)?.id || '';
    }
    const turnNodes = [];
    if (userNodeId && mapping[userNodeId]) {
      const queue = [...(mapping[userNodeId].children || [])];
      const visited = new Set([userNodeId]);
      while (queue.length) {
        const cid = queue.shift();
        if (!cid || visited.has(cid)) continue;
        visited.add(cid);
        const node = mapping[cid];
        if (!node) continue;
        // 遇到下一個使用者提問就停止（不混入後續回合）
        if (node.message?.author?.role === 'user') continue;
        turnNodes.push(node);
        for (const ch of node.children || []) queue.push(ch);
      }
    }
    debugLog?.push('turn-nodes:' + turnNodes.length);

    const entries = [];
    const seenKey = new Set();
    const assistantMsgIds = [];
    const containerIds = new Set();
    const turnShapeSummary = [];
    const addEntry = e => {
      const k = (e.kind || '') + '|' + (e.sandboxPath || e.fileId || e.url || '') + '|' + (e.name || '').toLowerCase();
      if (seenKey.has(k)) return;
      seenKey.add(k);
      entries.push(e);
    };

    const scanObj = (obj, msgId, depth = 0, inheritedContainerId = '') => {
      if (!obj || depth > 8) return;
      if (typeof obj === 'string') {
        const cntrMatches = obj.match(/\bcntr_[a-z0-9_-]{6,}\b/gi) || [];
        for (const c of cntrMatches) containerIds.add(c);
        const sbMatches = obj.match(/sandbox:\/[^\s)"'<>\\]+/gi) || [];
        for (const rawSb of sbMatches) {
          const sp = rawSb.replace(/^sandbox:/i, '');
          const seg = sp.split('/').pop() || '';
          let name = seg;
          try { name = decodeURIComponent(seg); } catch {}
          addEntry({kind: 'sandbox', sandboxPath: sp, containerId: inheritedContainerId, messageId: msgId, name: sanitizeFilename(name, 'ai-file.txt')});
        }
        const mntMatches = obj.match(/\/mnt\/data\/[^\s)"'<>\\,]+/g) || [];
        for (const sp of mntMatches) {
          const seg = sp.split('/').pop() || '';
          let name = seg;
          try { name = decodeURIComponent(seg); } catch {}
          if (DELIVERABLE_FILE_EXT_RE.test(name)) {
            addEntry({kind: 'sandbox', sandboxPath: sp, containerId: inheritedContainerId, messageId: msgId, name: sanitizeFilename(name, 'ai-file.txt')});
          }
        }
        return;
      }
      if (Array.isArray(obj)) {
        for (const it of obj) scanObj(it, msgId, depth + 1, inheritedContainerId);
        return;
      }
      if (typeof obj === 'object') {
        const ownCid = typeof obj.container_id === 'string' && /^cntr_[a-z0-9_-]{4,}$/i.test(obj.container_id) ? obj.container_id : '';
        if (ownCid) containerIds.add(ownCid);
        const cid = ownCid || inheritedContainerId;
        const fid = obj.file_id || obj.asset_pointer || obj.id;
        const fname = obj.name || obj.filename || obj.file_name || obj.title || obj.alt || '';
        const ctHint = String(obj.mime_type || obj.content_type || obj.type || '');
        const looksLikeImageObj = /image|dalle|multimodal/i.test(ctHint) ||
          (typeof obj.width === 'number' && typeof obj.height === 'number' && obj.width > 0 && obj.height > 0);
        if (!looksLikeImageObj && typeof fid === 'string' && /^(?:(?:file-service|sediment):\/\/)?(?:c?file)[-_][a-z0-9_-]{6,}$/i.test(fid)) {
          const cleanName = sanitizeFilename(fname, '');
          const isContainerFile = Boolean(cid || /^cfile[-_]/i.test(fid));
          if (cleanName && DELIVERABLE_FILE_EXT_RE.test(cleanName)) {
            addEntry({kind: isContainerFile ? 'container-file' : 'file-id', containerId: cid, fileId: fid, messageId: msgId, name: cleanName});
          } else if (isContainerFile && !cleanName && wantedNames.length === 1) {
            addEntry({kind: 'container-file', containerId: cid, fileId: fid, messageId: msgId, name: wantedNames[0]});
          }
        }
        if (typeof obj.sandbox_path === 'string' && obj.sandbox_path) {
          const seg = obj.sandbox_path.split('/').pop() || '';
          let dec = seg;
          try { dec = decodeURIComponent(seg); } catch {}
          addEntry({kind: 'sandbox', sandboxPath: obj.sandbox_path, containerId: cid, messageId: msgId, name: sanitizeFilename(fname || dec, 'ai-file.txt')});
        }
        if (typeof obj.download_url === 'string' && /^https?:\/\//i.test(obj.download_url)) {
          addEntry({kind: 'url', url: obj.download_url, messageId: msgId, name: sanitizeFilename(fname, 'ai-file.txt')});
        }
        for (const val of Object.values(obj)) {
          scanObj(val, msgId, depth + 1, cid);
        }
      }
    };

    for (const node of turnNodes) {
      const msg = node?.message;
      if (!msg) continue;
      const msgId = msg.id || node.id || '';
      const role = msg.author?.role || '?';
      const rcpt = msg.recipient && msg.recipient !== 'all' ? ('->' + msg.recipient) : '';
      const ct = msg.content?.content_type || '?';
      if (turnShapeSummary.length < 6) {
        const allMeta = msg.metadata ? Object.keys(msg.metadata).slice(0, 6) : [];
        turnShapeSummary.push(role + rcpt + ':' + ct + (allMeta.length ? '[' + allMeta.join(',') + ']' : ''));
      }
      if (msg.author?.role === 'assistant') assistantMsgIds.push(msgId);
      scanObj(msg.content, msgId, 0, '');
      scanObj(msg.metadata, msgId, 0, '');
    }
    if (turnShapeSummary.length) debugLog?.push('tn-shape:' + turnShapeSummary.join('|').slice(0, 180));
    // 若本回合未發現 container_id / cfile_，往整份對話映射中尋找與目標檔名精準吻合的最新容器／檔案指標（僅限非圖片檔）
    if (containerIds.size === 0 && wantedNames.length > 0 && !entries.some(e => e.kind === 'container-file' || e.kind === 'url')) {
      const wantedLower = wantedNames.map(w => w.toLowerCase());
      const recentNodes = allNodes
        .filter(n => n?.message && n.message.author?.role !== 'user')
        .sort((a, b) => (b.message?.create_time || 0) - (a.message?.create_time || 0))
        .slice(0, 40);
      for (const n of recentNodes) {
        const raw = JSON.stringify(n.message || '');
        if (!wantedLower.some(w => raw.toLowerCase().includes(w)) && !/\bcntr_[a-z0-9_-]{6,}\b/i.test(raw)) continue;
        const msgId = n.message.id || n.id || '';
        scanObj(n.message.content, msgId, 0, '');
        scanObj(n.message.metadata, msgId, 0, '');
      }
    }
    if (containerIds.size > 0) debugLog?.push('tn-cntr:' + containerIds.size);

    // 若找到 container_id 但尚未取得 cfile_，主動向容器檔案清單 API 查詢精準 cfile_ ID
    if (containerIds.size > 0 && !entries.some(e => e.kind === 'container-file')) {
      for (const cid of containerIds) {
        try {
          const listRes = await fetch('/backend-api/containers/' + encodeURIComponent(cid) + '/files', {
            credentials: 'include',
            headers
          });
          if (listRes.ok) {
            const listJson = await listRes.json().catch(() => null);
            const items = Array.isArray(listJson?.data) ? listJson.data : (Array.isArray(listJson?.files) ? listJson.files : []);
            for (const it of items) {
              const fpath = String(it?.path || it?.name || it?.filename || '');
              const base = sanitizeFilename(fpath.split('/').pop() || '', '');
              const cfid = String(it?.id || it?.file_id || '');
              if (cfid && base && DELIVERABLE_FILE_EXT_RE.test(base)) {
                const matchWanted = !wantedNames.length || wantedNames.some(w => w.toLowerCase() === base.toLowerCase());
                if (matchWanted) {
                  addEntry({kind: 'container-file', containerId: cid, fileId: cfid, messageId: assistantMsgIds.at(-1) || '', name: base});
                }
              }
            }
          } else {
            debugLog?.push('cntr-list-' + listRes.status);
          }
        } catch {}
      }
    }
    // 優先排序：明確 container-file / url 排在舊式 sandbox API 之前
    entries.sort((a, b) => {
      const rank = k => k === 'url' ? 0 : k === 'container-file' ? 1 : k === 'file-id' ? 2 : 3;
      return rank(a.kind) - rank(b.kind);
    });
    return {entries, token, convId, assistantMsgIds};
  }

  async function captureAnswerFiles(targets, jobId = '') {
    const info = collectAnswerFilesFromTargets(targets);
    const captured = [];
    const debugLog = [];
    const MAX_FILE_BYTES = 6 * 1024 * 1024;
    const wantedNames = info.files.map(f => f.name).filter(Boolean);

    // ChatGPT：若有檔案卡片或 sandbox 連結，優先向官方 conversation JSON 查詢精準 message_id、sandbox_path 與 file_id
    let cgDiscovery = null;
    if (host === 'chatgpt.com' && info.files.some(f => f.kind === 'sandbox' || f.kind === 'chatgpt-chip')) {
      cgDiscovery = await discoverChatGptTurnDeliverables(jobId, wantedNames, debugLog);
      debugLog.push('cg-discovered:' + (cgDiscovery.entries?.length || 0));
    }

    const downloadFromUrl = async (fetchUrl, fallbackName, authToken = '') => {
      if (!fetchUrl) return null;
      if (/^data:/i.test(fetchUrl)) {
        try {
          const res = await fetch(fetchUrl);
          const blob = await res.blob();
          if (blob.size > 0 && blob.size <= MAX_FILE_BYTES) {
            const chk = await validateFileBlobInPage(fallbackName, blob.type, blob);
            if (!chk.ok) {
              debugLog.push('reject-data:' + chk.reason);
              return null;
            }
            let textContent = '';
            if (chk.isText && blob.size <= 1024 * 1024) {
              try { textContent = (await blob.text()).slice(0, 40000); } catch {}
            }
            return {
              name: fallbackName,
              type: chk.mime,
              size: blob.size,
              dataUrl: fetchUrl,
              textContent
            };
          }
        } catch {}
        return null;
      }
      // 策略 2：頁內含憑證 fetch
      try {
        const headers = (authToken && fetchUrl.startsWith('/')) ? {Authorization: 'Bearer ' + authToken} : {};
        const res = await fetch(fetchUrl, {credentials: 'include', headers});
        if (res.ok) {
          const blob = await res.blob();
          if (blob && blob.size > 0 && blob.size <= MAX_FILE_BYTES) {
            const cdName = parseCdFilename(res.headers.get('content-disposition'));
            const finalName = cdName || fallbackName;
            const rawMime = blob.type || res.headers.get('content-type')?.split(';')[0]?.trim() || 'application/octet-stream';
            const chk = await validateFileBlobInPage(finalName, rawMime, blob);
            if (!chk.ok) {
              debugLog.push('reject-fetch:' + chk.reason);
              return null;
            }
            const mime = chk.mime;
            const dataUrl = await blobToDataUrl(blob);
            let textContent = '';
            if (chk.isText && blob.size <= 1024 * 1024) {
              try { textContent = (await blob.text()).slice(0, 40000); } catch {}
            }
            if (dataUrl && dataUrl.startsWith('data:')) {
              return {
                name: finalName,
                type: mime,
                size: blob.size,
                dataUrl,
                textContent,
                sourceUrl: /^https?:\/\//i.test(fetchUrl) ? fetchUrl : ''
              };
            }
          }
        } else {
          debugLog.push('fetch-' + res.status);
        }
      } catch (e) {
        debugLog.push('fetch-cors');
      }
      // 策略 3：受 CORS 限制時交由背景 Service Worker 下載
      const absUrl = fetchUrl.startsWith('/') ? (location.origin + fetchUrl) : fetchUrl;
      if (/^https?:\/\//i.test(absUrl)) {
        return {
          name: fallbackName,
          sourceUrl: absUrl,
          needsWorkerFetch: true
        };
      }
      return null;
    };

    const capturedNames = new Set();
    const pushCaptured = obj => {
      if (!obj || captured.length >= 4) return;
      const k = String(obj.name || '').toLowerCase();
      if (k && capturedNames.has(k)) return;
      if (k) capturedNames.add(k);
      captured.push(obj);
    };

    // 先處理 ChatGPT conversation API 查到的精準檔案指標
    if (cgDiscovery && cgDiscovery.entries.length) {
      for (const entry of cgDiscovery.entries) {
        if (captured.length >= 4) break;
        if (capturedNames.has(String(entry.name || '').toLowerCase())) continue;
        let resolved = null;
        if (entry.kind === 'url') {
          resolved = {url: entry.url};
        } else if (entry.kind === 'container-file') {
          resolved = await resolveChatGptContainerFile(entry.containerId, entry.fileId, entry.name, cgDiscovery.token, cgDiscovery.convId, debugLog);
        } else if (entry.kind === 'sandbox') {
          resolved = await resolveChatGptSandboxResource(entry.sandboxPath, entry.messageId, entry.name, cgDiscovery.token, cgDiscovery.convId, debugLog);
          if (!resolved && cgDiscovery.assistantMsgIds?.length) {
            for (const aid of [...cgDiscovery.assistantMsgIds].reverse()) {
              if (aid === entry.messageId) continue;
              resolved = await resolveChatGptSandboxResource(entry.sandboxPath, aid, entry.name, cgDiscovery.token, cgDiscovery.convId, debugLog);
              if (resolved) break;
            }
          }
        } else if (entry.kind === 'file-id') {
          const u = await resolveChatGptFileIdUrl(entry.fileId, cgDiscovery.convId, cgDiscovery.token, debugLog);
          if (u) resolved = {url: u};
        }
        if (resolved?.expired) {
          // 該沙盒已回報 ace_pod_expired，不再浪費時間重複打 404，直接交由後續點擊攔截備援
          continue;
        }
        if (resolved?.directFile) {
          pushCaptured(resolved.directFile);
        } else if (resolved?.fileId) {
          const cr = await resolveChatGptContainerFile(resolved.containerId || '', resolved.fileId, entry.name, cgDiscovery.token, cgDiscovery.convId, debugLog);
          if (cr?.directFile) pushCaptured(cr.directFile);
          else if (cr?.url) {
            const got = await downloadFromUrl(cr.url, entry.name, cgDiscovery.token);
            if (got) pushCaptured(got);
          }
        } else if (resolved?.url) {
          const got = await downloadFromUrl(resolved.url, entry.name, cgDiscovery.token);
          if (got) pushCaptured(got);
        }
      }
    }

    // 再處理 DOM 掃描到的每個檔案項目（跳過已抓到同名的）
    for (const item of info.files) {
      if (captured.length >= 4) break;
      if (capturedNames.has(item.name.toLowerCase())) continue;

      if (item.kind === 'artifact-text' && item.inlineText) {
        const mime = /\.md$/i.test(item.name) ? 'text/markdown;charset=utf-8'
          : /\.json$/i.test(item.name) ? 'application/json;charset=utf-8'
          : /\.csv$/i.test(item.name) ? 'text/csv;charset=utf-8'
          : /\.html?$/i.test(item.name) ? 'text/html;charset=utf-8'
          : 'text/plain;charset=utf-8';
        const blob = new Blob([item.inlineText], {type: mime});
        const dataUrl = await blobToDataUrl(blob);
        pushCaptured({
          name: item.name,
          type: mime,
          size: blob.size,
          dataUrl,
          textContent: item.inlineText.slice(0, 25000)
        });
        continue;
      }

      let fetchUrl = item.href;
      if (item.kind === 'sandbox' || item.kind === 'chatgpt-chip') {
        const tok = cgDiscovery?.token || '';
        const cid = cgDiscovery?.convId || '';
        const tryMsgIds = [item.messageId, ...(cgDiscovery?.assistantMsgIds || []).slice().reverse(), '']
          .filter((v, i, arr) => arr.indexOf(v) === i);
        let resolved = null;
        for (const mid of tryMsgIds) {
          resolved = await resolveChatGptSandboxResource(item.sandboxPath || ('/mnt/data/' + item.name), mid, item.name, tok, cid, debugLog);
          if (resolved) break;
        }
        if (resolved?.expired) continue;
        if (resolved?.directFile) {
          pushCaptured(resolved.directFile);
          continue;
        }
        if (resolved?.fileId) {
          fetchUrl = await resolveChatGptFileIdUrl(resolved.fileId, cid, tok, debugLog);
        } else {
          fetchUrl = resolved?.url || '';
        }
        if (!fetchUrl) continue;
      }
      if (!fetchUrl) continue;
      const got = await downloadFromUrl(fetchUrl, item.name, cgDiscovery?.token || '');
      if (got) pushCaptured(got);
    }
    const clickableChips = info.files
      .filter(f => f && f.name && !capturedNames.has(f.name.toLowerCase()))
      .map(f => ({name: f.name, kind: f.kind}));
    return {files: captured, clickableChips, debug: debugLog.slice(0, 20)};
  }

  function clickFileChipForJob(m) {
    const targetName = String(m.name || '').trim().toLowerCase();
    if (!targetName) return {clicked: false, reason: 'empty-name'};
    const users = list(config.user);
    let anchor = users.at(-1);
    if (!anchor || !hasJob(anchor, m.job)) anchor = findUserAnchorByJob(m.job);
    if (!anchor) return {clicked: false, reason: 'no-anchor'};
    const userTurn = liftToUserTurn(anchor);
    let followingAnswers = listAfter(config.answers, userTurn, m.job);
    if (!followingAnswers.length) followingAnswers = findFallbackAnswersAfter(userTurn, m.job);
    const hasLargeImg = node => {
      if (!node) return false;
      for (const img of queryIn(node, 'img')) {
        const rect = img.getBoundingClientRect?.() || {width: 0, height: 0};
        if ((rect.width || 0) >= 64 || (rect.height || 0) >= 64 || (img.naturalWidth || 0) >= 120 || (img.naturalHeight || 0) >= 120) {
          return true;
        }
      }
      return false;
    };
    const matchedTargets = [];
    for (const ans of followingAnswers) {
      const scope = findAnswerContainer(ans) || ans;
      const rawEls = queryIn(scope, 'a, button, [role="button"], [data-testid*="file" i], span, div')
        .filter(el => visible(el) && !el.closest?.('pre, code'));
      const hits = [];
      for (const el of rawEls) {
        if (hasLargeImg(el)) continue;
        const txt = (el.innerText || el.textContent || el.getAttribute?.('aria-label') || el.getAttribute?.('title') || '').trim();
        if (!txt || txt.length > 220) continue;
        const fname = extractChipFilename(txt);
        if (!fname || fname.toLowerCase() !== targetName) continue;
        hits.push(el);
      }
      // 只保留最內層命中的元素，避免外層大 div 搶先被點到！
      const innermost = hits.filter(el => !hits.some(other => other !== el && containsCrossingShadow(el, other)));
      const describeChain = node => {
        const parts = [];
        let cur = node;
        for (let d = 0; d < 4 && cur && cur !== document.body; d++) {
          const t = (cur.tagName || '').toLowerCase();
          const role = cur.getAttribute?.('role');
          const href = cur.getAttribute?.('href');
          parts.push(t + (role ? '[' + role + ']' : '') + (href ? '(href)' : ''));
          cur = parentCrossingShadow(cur);
        }
        return parts.join('<');
      };
      for (const el of innermost) {
        const anc = el.closest?.('a, button, [role="button"]');
        let clickable = el;
        if (anc && !hasLargeImg(anc)) {
          const ancText = (anc.innerText || anc.textContent || anc.getAttribute?.('aria-label') || '').trim();
          const ancAria = (anc.getAttribute?.('aria-label') || anc.getAttribute?.('title') || '').trim();
          const badAria = /(?:download\s*image|下載圖片|下载图片|copy|複製|复制)/i.test(ancAria);
          if (!badAria && ancText.length <= 360 && ancText.toLowerCase().includes(targetName)) {
            clickable = anc;
          }
        }
        // 若無標準 a/button 祖先，往上最多找 3 層檢查是否有 cursor:pointer 或 tabindex 的卡片容器，或卡片內的獨立下載鈕
        if (clickable === el) {
          let cur = parentCrossingShadow(el);
          for (let depth = 0; depth < 3 && cur && cur !== scope && cur !== document.body; depth++) {
            if (hasLargeImg(cur)) break;
            const cText = (cur.innerText || cur.textContent || '').trim();
            if (cText.length > 320) break;
            const dlBtn = queryIn(cur, 'a[download], button[aria-label*="Download" i], button[aria-label*="下載"], button[aria-label*="下载"], a[href^="sandbox:"]').find(b => visible(b) && !hasLargeImg(b));
            if (dlBtn) { clickable = dlBtn; break; }
            try {
              const st = typeof getComputedStyle === 'function' ? getComputedStyle(cur) : null;
              if (st?.cursor === 'pointer' || cur.hasAttribute?.('tabindex')) {
                clickable = cur;
                break;
              }
            } catch {}
            cur = parentCrossingShadow(cur);
          }
        }
        const href = (clickable.getAttribute?.('href') || '').trim();
        const tag = clickable.tagName?.toLowerCase() || '';
        const score = (/^sandbox:/i.test(href) || clickable.hasAttribute?.('download')) ? 4
          : (tag === 'a' || tag === 'button' || clickable.getAttribute?.('role') === 'button') ? 3
          : (clickable !== el) ? 2 : 1;
        matchedTargets.push({clickable, score, tag, chain: describeChain(el)});
      }
    }
    matchedTargets.sort((a, b) => b.score - a.score);
    for (const item of matchedTargets) {
      const clickable = item.clickable;
      if (hasLargeImg(clickable)) continue;
      try {
        const textPreview = (clickable.innerText || clickable.textContent || clickable.getAttribute?.('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 60);
        try { clickable.dispatchEvent(new MouseEvent('pointerdown', {bubbles: true, cancelable: true})); } catch {}
        clickable.click();
        return {
          clicked: true,
          tag: item.tag,
          role: clickable.getAttribute?.('role') || '',
          chain: item.chain,
          textPreview
        };
      } catch {}
    }
    return {clicked: false, reason: 'no-safe-chip'};
  }

  async function fetchBlobUrlInPage(m) {
    const url = String(m.url || '').trim();
    const fallbackName = sanitizeFilename(m.name || 'ai-file.txt', 'ai-file.txt');
    if (!/^blob:/i.test(url)) return {file: null, reason: 'not-blob'};
    try {
      const res = await fetch(url);
      if (!res.ok) return {file: null, reason: 'blob-http-' + res.status};
      const blob = await res.blob();
      if (!blob || blob.size === 0 || blob.size > 6 * 1024 * 1024) return {file: null, reason: 'blob-size-' + (blob?.size || 0)};
      const chk = await validateFileBlobInPage(fallbackName, blob.type || 'application/octet-stream', blob);
      if (!chk.ok) return {file: null, reason: chk.reason};
      const dataUrl = await blobToDataUrl(blob);
      const mime = chk.mime;
      let textContent = '';
      if (chk.isText && blob.size <= 1024 * 1024) {
        try { textContent = (await blob.text()).slice(0, 40000); } catch {}
      }
      return {file: {name: fallbackName, type: mime, size: blob.size, dataUrl, textContent}};
    } catch {
      return {file: null, reason: 'blob-exc'};
    }
  }

  function sanitizeExtractedText(raw) {
    if (!raw) return '';
    return String(raw)
      // 移除任何殘留的 base64 / blob / AI 私有簽名圖片 Markdown（含跨行 alt）
      .replace(/!\[[\s\S]*?\]\(\s*(?:data:image\/[^)\s]+|blob:[^)\s]+|https?:\/\/[^)\s]*(?:chatgpt\.com\/backend-api|oaiusercontent\.com|googleusercontent\.com|lh3\.google|claude\.ai\/api)[^)\s]*)\s*\)/gi, '')
      // 移除裸露的 data:image/...;base64,... 超長亂碼
      .replace(/data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=\s]{32,}/gi, '')
      // 移除超長私有圖片網址裸連結
      .replace(/https?:\/\/[^\s<>()]+(?:chatgpt\.com\/backend-api\/estuary|oaiusercontent\.com\/files)[^\s<>()]*/gi, '')
      // 移除 ChatGPT 圖片卡片 UI 殘留的獨立標題行（例如「已建立圖片」）
      .replace(/^[ \t]*(?:已建立圖片|已生成圖片|Image created|Generated image)[ \t]*$/gmi, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function extractText(el) {
    if (!el) return '';
    // 若容器內有專屬 markdown 回答區塊（例如各大 AI 的正文區），優先轉為標準 Markdown 保留表格與格式
    const allMarkdowns = queryIn(el, '.markdown, .markdown-body, .ds-markdown, .prose, .standard-markdown, .response-message-content, .segment-content-box, [class*="response-content-markdown"], ms-cmark-node, .turn-content, message-content').filter(visible);
    const markdowns = allMarkdowns.filter(node =>
      !allMarkdowns.some(other => other !== node && containsCrossingShadow(other, node))
    );
    let mdJoined = '';
    if (markdowns.length) {
      mdJoined = markdowns
        .map(n => sanitizeExtractedText(domToMarkdown(n)) || sanitizeExtractedText((n.innerText || n.textContent || '').trim()))
        .filter(Boolean)
        .join('\n\n');
    }
    const wholeMd = sanitizeExtractedText(domToMarkdown(el)) || sanitizeExtractedText(cleanText(el));
    // 若整個回答容器還有位於 .markdown 之外的大段正文（例如新版分段卡片或混合排版），以較完整者為準
    if (mdJoined && (!wholeMd || wholeMd.length <= mdJoined.length + 120)) {
      return mdJoined;
    }
    return wholeMd || mdJoined;
  }

  function overlapsComposer(el, comp) {
    if (!el || !comp) return false;
    return el === comp || containsCrossingShadow(el, comp) || containsCrossingShadow(comp, el);
  }

  function hasJobInRoots(rootNode, job) {
    if (!rootNode || !job) return false;
    if (hasJob(rootNode, job)) return true;
    for (const root of getRoots(rootNode)) {
      if (root === rootNode) continue;
      if (normal(root.textContent).includes(job)) return true;
    }
    return false;
  }

  function inspectDom(job) {
    const scope = document.querySelector('main') || document.body;
    const roots = getRoots(document);
    const testIds = new Set();
    const roles = new Set();
    const dataKeys = new Set();
    for (const r of roots) {
      let els = [];
      try { els = r.querySelectorAll('[data-testid], [role], [data-message-author-role], [data-turn]'); } catch {}
      for (const el of els) {
        const tid = el.getAttribute?.('data-testid');
        if (tid && testIds.size < 25) testIds.add(tid);
        const role = el.getAttribute?.('role');
        if (role && roles.size < 15) roles.add(role);
        for (const attr of el.getAttributeNames?.() || []) {
          if ((attr.includes('message') || attr.includes('turn') || attr.includes('author') || attr.includes('role')) && dataKeys.size < 15) {
            dataKeys.add(attr + '=' + (el.getAttribute(attr) || '').slice(0, 24));
          }
        }
      }
    }
    const blocks = [];
    if (scope) {
      const candidates = queryIn(scope, 'article, section, div, p').filter(el => {
        if (!visible(el)) return false;
        if (el.closest?.('form, nav, header, footer, aside')) return false;
        const t = (el.innerText || '').trim();
        return t.length >= 15 && t.length <= 20000 && el.children.length <= 8;
      });
      const seen = new Set();
      for (const el of candidates.slice(-30)) {
        const t = (el.innerText || '').trim();
        const sig = t.slice(0, 30);
        if (seen.has(sig)) continue;
        seen.add(sig);
        blocks.push({
          tag: el.tagName.toLowerCase(),
          tid: el.getAttribute?.('data-testid') || undefined,
          cls: typeof el.className === 'string' ? el.className.trim().slice(0, 60) : undefined,
          len: t.length,
          head: t.slice(0, 24)
        });
        if (blocks.length >= 6) break;
      }
    }
    return {
      title: (document.title || '').slice(0, 40),
      mainCount: document.querySelectorAll('main').length,
      iframeCount: document.querySelectorAll('iframe').length,
      shadowRoots: Math.max(0, roots.length - 1),
      bodyTextLen: (document.body?.innerText || '').trim().length,
      bodyHasJob: hasJobInRoots(document.body, job),
      testIds: [...testIds],
      dataKeys: [...dataKeys],
      blocks
    };
  }

  function findUserAnchorByJob(job) {
    const comp = composer().element;
    const mains = [...document.querySelectorAll('main')];
    const scope = mains.find(m => hasJobInRoots(m, job)) || document.body;
    if (!scope || !hasJobInRoots(scope, job)) return null;
    // 優先從常見回合容器找包含本回合 UUID 的最內層節點
    const turnSelectors = ['article', '[data-testid*="turn"]', '[data-testid*="message"]', '[role="article"]'];
    for (const sel of turnSelectors) {
      const hits = queryIn(scope, sel)
        .filter(el => visible(el) && !overlapsComposer(el, comp) && hasJobInRoots(el, job));
      if (hits.length) {
        const innermost = hits.filter(el => !hits.some(other => other !== el && containsCrossingShadow(el, other)));
        return innermost.at(-1) || hits.at(-1);
      }
    }
    // 最後備援：在對話主區域內直接找包含 job 的最深層可見文字元素
    const all = queryIn(scope, 'div, p, section, li, span').filter(el => {
      if (!visible(el) || overlapsComposer(el, comp)) return false;
      if (el.closest?.('form, nav, header, footer, aside, textarea, [contenteditable="true"]')) return false;
      return hasJobInRoots(el, job);
    });
    if (!all.length) return null;
    const deepest = all.filter(el => !all.some(other => other !== el && containsCrossingShadow(el, other)));
    return deepest.at(-1) || all.at(-1);
  }

  function findFallbackAnswersAfter(anchor, job, promptNorm = '') {
    const comp = composer().element;
    const userTurn = liftToUserTurn(anchor);
    const scope = [...document.querySelectorAll('main')].find(m => containsCrossingShadow(m, userTurn)) || document.body;
    if (!scope || !userTurn) return [];
    const validCandidate = el =>
      visible(el) && !overlapsComposer(el, comp) && !isFooterOrDisclaimer(el) &&
      !isUserTurnNode(el, userTurn) && isAfter(userTurn, el) && !hasJobInRoots(el, job);
    // 備援 1：找 userTurn 之後的所有非使用者 article / turn 容器
    const turns = queryIn(scope, 'article, [data-testid*="turn"], [role="article"]')
      .filter(validCandidate);
    if (turns.length) return turns;
    // 備援 2：找 userTurn 之後的 markdown / prose 回答區塊
    const blocks = queryIn(scope, '.markdown, .markdown-body, .ds-markdown, .prose, .standard-markdown, message-content')
      .filter(validCandidate);
    if (blocks.length) return blocks;
    // 備援 3：若已知主流平台仍在串流生成且尚未渲染出回答容器，先等待而非急著掃兄弟節點
    if (configuration[host] && first(config.stop)) return [];
    // 只從完整 userTurn 往上找後續兄弟節點；若 cur 還在段落／行內層（P/SPAN/LI 等），直接先爬升出使用者氣泡，絕不把同一則提問的其他段落當成 AI 回答！
    const inlineOrParaTags = new Set(['P', 'SPAN', 'LI', 'UL', 'OL', 'CODE', 'PRE', 'BLOCKQUOTE', 'A', 'STRONG', 'EM', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6']);
    let cur = userTurn;
    while (cur && cur !== scope && cur !== document.body) {
      if (inlineOrParaTags.has(cur.tagName)) {
        cur = parentCrossingShadow(cur);
        continue;
      }
      const nextSiblings = [];
      let sib = cur.nextElementSibling;
      while (sib) {
        if (validCandidate(sib)) {
          const sibText = extractText(sib);
          const sibMedia = collectAnswerMedia(sib);
          if ((sibText.length > 0 && !isDisclaimerText(sibText) && !isResonancePromptText(sibText, promptNorm)) ||
              sibMedia.images.length > 0 || sibMedia.pendingCount > 0) {
            nextSiblings.push(sib);
          }
        }
        sib = sib.nextElementSibling;
      }
      if (nextSiblings.length) return nextSiblings;
      cur = parentCrossingShadow(cur);
    }
    return [];
  }

  function hasJob(el, job) {
    if (!el || !job) return false;
    return normal(el.innerText).includes(job) || normal(el.textContent).includes(job);
  }

  function isStreaming(answer) {
    if (first(config.stop)) return true;
    if (config.streaming && first(config.streaming)) return true;
    let cur = answer;
    while (cur && cur !== document.body) {
      if (cur.getAttribute?.('data-is-streaming') === 'true' ||
          cur.classList?.contains('result-streaming')) {
        return true;
      }
      cur = parentCrossingShadow(cur);
    }
    return false;
  }

  function clearInput(input) {
    input.focus();
    if (input.tagName === 'TEXTAREA') {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(input, '');
      input.dispatchEvent(new InputEvent('input', {
        bubbles: true, composed: true, inputType: 'deleteContentBackward', data: null
      }));
      return;
    }
    try {
      const sel = window.getSelection();
      if (sel) {
        const range = document.createRange();
        range.selectNodeContents(input);
        sel.removeAllRanges();
        sel.addRange(range);
      }
      document.execCommand('delete', false);
    } catch {}
    if (normal(inputText(input))) {
      input.textContent = '';
      input.dispatchEvent(new InputEvent('input', {
        bubbles: true, composed: true, inputType: 'deleteContentBackward', data: null
      }));
    }
  }

  function prepare() {
    const route = path(), input = composer().element;
    if (!input) throw Error('找不到輸入框，請登入官方聊天頁');
    let existingText = inputText(input);
    // 若殘留的是上一次未送出的共鳴草稿（平台自動還原），直接代為清空
    if (normal(existingText) && existingText.trim().startsWith('〔共鳴回合 ')) {
      clearInput(input);
      existingText = inputText(input);
    }
    if (normal(existingText)) {
      throw Error('輸入框已有文字，請先清空（偵測到：「' + existingText.trim().slice(0, 40) + '」）');
    }
    if (first(config.stop)) throw Error('這個分頁仍在回答，請等待完成');
    return {path: route};
  }

  function insertAsParagraphs(input, text) {
    try {
      const lines = text.replace(/\r\n?/g, '\n').split('\n');
      const frag = document.createDocumentFragment();
      for (const line of lines) {
        const p = document.createElement('p');
        if (line) p.textContent = line;
        else p.appendChild(document.createElement('br'));
        frag.appendChild(p);
      }
      input.replaceChildren(frag);
      input.dispatchEvent(new InputEvent('input', {
        bubbles: true, composed: true, inputType: 'insertFromPaste', data: null
      }));
      return true;
    } catch {
      return false;
    }
  }

  function stripMarkdownSyntax(text) {
    return (text || '')
      .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/^[ \t]*\|?[\s:|-]+\|?[ \t]*$/gm, '')
      .replace(/[`*_~#>|]/g, '');
  }

  function focusEnd(input) {
    input.focus();
    try {
      const sel = window.getSelection();
      if (sel) {
        const range = document.createRange();
        range.selectNodeContents(input);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    } catch {}
  }

  function insertViaPaste(input, text) {
    focusEnd(input);
    try {
      const dt = new DataTransfer();
      dt.setData('text/plain', text);
      const pasteEvent = new ClipboardEvent('paste', {
        bubbles: true, cancelable: true, clipboardData: dt
      });
      input.dispatchEvent(pasteEvent);
      return true;
    } catch {
      return false;
    }
  }

  function insertPrompt(input, text, job) {
    input.focus();
    const expectedLen = normal(text).length;
    const plainExpectedLen = normal(stripMarkdownSyntax(text)).length || expectedLen;
    const minCompleteLen = Math.floor(Math.min(expectedLen, plainExpectedLen) * 0.82);
    const isComplete = () => {
      const cur = normal(inputText(input));
      if (!cur || cur.length < minCompleteLen) return false;
      if (job && !cur.includes(job)) return false;
      return true;
    };

    if (input.tagName === 'TEXTAREA') {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(input, text);
      input.dispatchEvent(new InputEvent('input', {
        bubbles: true, composed: true, inputType: 'insertText', data: text
      }));
      return 'textarea';
    }

    // Claude（Tiptap / ProseMirror）優先使用原生剪貼簿 paste 事件（同步更新編輯器內部狀態），再備援 <p> 段落寫入
    if (host === 'claude.ai' || (host === 'grok.com' && text.length > 600)) {
      insertViaPaste(input, text);
      if (isComplete()) return 'paste';
      clearInput(input);
      if (text.includes('\n')) {
        if (insertAsParagraphs(input, text) && isComplete()) return 'paragraphs';
        clearInput(input);
      }
    }

    // Gemini（Quill .ql-editor）對上千字長文用 execCommand('insertText') 會阻塞主執行緒 20-30 秒，
    // 改優先使用單次 DocumentFragment 段落寫入或 paste 事件，可縮短至 1 秒內完成！
    if (host === 'gemini.google.com' && text.length > 600) {
      if (insertAsParagraphs(input, text) && isComplete()) return 'paragraphs';
      clearInput(input);
      insertViaPaste(input, text);
      if (isComplete()) return 'paste';
      clearInput(input);
    }

    // 明確把游標放進 contenteditable 編輯器內，避免背景分頁時 execCommand 無效
    focusEnd(input);

    // 方式 1：標準 execCommand（同時檢查開頭 job 識別碼與總字數是否完整）
    let inserted = false;
    try {
      inserted = document.execCommand('insertText', false, text);
    } catch {}
    if (inserted && isComplete()) return 'execCommand';

    // 方式 2：ProseMirror / Quill 原生 <p> 段落寫入
    clearInput(input);
    if (insertAsParagraphs(input, text) && isComplete()) return 'paragraphs';

    // 方式 3：透過模擬貼上事件寫入
    clearInput(input);
    insertViaPaste(input, text);
    if (isComplete() || normal(inputText(input))) return 'paste-fallback';

    // 方式 4：最後備援直接寫入文字節點並派發 input 事件
    try {
      input.textContent = text;
      input.dispatchEvent(new InputEvent('input', {
        bubbles: true, composed: true, inputType: 'insertText', data: text
      }));
    } catch {}
    return normal(inputText(input)) ? 'textContent' : '';
  }

  function textMatchesPrompt(actual, expected, job, rawPrompt) {
    if (actual === expected) return true;
    if (!job || !actual.includes(job)) return false;
    // ProseMirror（特別是 Claude）會把 Markdown 表格、粗體與 [文字](長網址) 轉為富文本節點，
    // 導致 innerText 字數少於原始 Markdown 字串；以去語法純文字長度與結尾片段核對是否真的有被截斷。
    const plainExpected = normal(stripMarkdownSyntax(rawPrompt || ''));
    const refLen = Math.min(expected.length, plainExpected.length || expected.length);
    if (actual.length >= Math.max(20, Math.floor(refLen * 0.7))) return true;
    if (plainExpected.length >= 20) {
      const tail = plainExpected.slice(-14);
      if (tail && actual.includes(tail) && actual.length >= Math.max(20, Math.floor(refLen * 0.45))) {
        return true;
      }
    }
    return false;
  }

  async function confirmSubmitted(m) {
    for (let i = 0; i < 40; i++) {
      await new Promise(resolve => setTimeout(resolve, 150));
      const latest = list(config.user).at(-1);
      if (latest && hasJob(latest, m.job)) return {state: 'sent'};
      if (findUserAnchorByJob(m.job)) return {state: 'sent'};
      const field = composer().element;
      if (first(config.stop) && (!field || !normal(inputText(field)))) return {state: 'sent'};
    }
    throw Error('[SUBMIT_UNCONFIRMED] 已嘗試送出，尚未確認頁面接受；請查看官方分頁，避免重複送出');
  }

  function dataUrlToFile(item) {
    const comma = item.dataUrl.indexOf(',');
    const meta = item.dataUrl.slice(0, comma);
    const mimeMatch = meta.match(/data:([^;]+);base64/i);
    const mime = mimeMatch ? mimeMatch[1] : (item.type || 'application/octet-stream');
    const binary = atob(item.dataUrl.slice(comma + 1));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const lastModified = Number(item.lastModified) > 0 ? Number(item.lastModified) : Date.now();
    return new File([bytes], item.name || 'attachment', {type: mime, lastModified});
  }

  function composerAttachmentScope(input) {
    // 優先鎖定完整輸入區外殼（Gemini 的附件預覽在 input-area-v2；Claude 在 fieldset 或 chat-input-grid-container）
    const outer = input?.closest?.('input-area-v2, input-container, .input-area-container, [data-testid="chat-input-grid-container"], form, fieldset');
    if (outer) {
      // 若 fieldset 外層還有緊鄰的附件列容器（且不含歷史對話），再往外看 1 層確保能偵測到上方檔案預覽卡片
      const p = outer.parentElement;
      if (p && p !== document.body && p.tagName !== 'MAIN' &&
          !queryIn(p, '[data-testid="user-message"], [data-message-author-role], user-query, article').length) {
        return p;
      }
      return outer;
    }
    let cur = input;
    for (let i = 0; i < 6 && cur?.parentElement && cur.parentElement !== document.body && cur.parentElement.tagName !== 'MAIN'; i++) {
      const next = cur.parentElement;
      // 絕不爬升進包含歷史對話的容器，避免把過去提過的檔名誤判成新附件！
      if (queryIn(next, '[data-testid="user-message"], [data-message-author-role], user-query, article').length) break;
      cur = next;
    }
    return cur || document;
  }

  function countAttachmentPreviews(input, expectedNames = []) {
    const scope = composerAttachmentScope(input);
    const selector = [
      'img[src^="blob:"]',
      'img[src^="data:"]',
      'file-preview',
      'uploader-file-preview',
      'uploader-file-preview-container',
      '[data-testid="file-thumbnail"]',
      '[data-testid*="pasted" i]',
      '[data-testid*="attachment" i]',
      '[data-testid*="file-preview" i]',
      '[data-testid*="file" i]',
      '[data-test-id*="file" i]',
      '[class*="attachment" i]',
      '[class*="file-chip" i]',
      '[class*="file-preview" i]',
      'button[aria-label*="Remove" i]',
      'button[aria-label*="移除"]',
      'button[aria-label*="Delete" i]',
      'button[aria-label*="刪除"]'
    ].join(', ');
    let count = queryIn(scope, selector).filter(el => visible(el) && el.tagName !== 'INPUT').length;
    // 備援核對：精準計算檔名在輸入區（扣除編輯框本身）出現次數，並於 beforeCount 與 afterCount 使用完全相同基準，避免誤判
    if (Array.isArray(expectedNames) && expectedNames.length) {
      const scopeText = normal(scope.innerText || scope.textContent || '');
      const editorText = normal(inputText(input));
      const nonEditorText = editorText && scopeText.includes(editorText)
        ? scopeText.replace(editorText, '')
        : scopeText;
      for (const name of expectedNames) {
        const cleanName = normal(name);
        if (!cleanName) continue;
        let idx = 0;
        let hits = 0;
        while ((idx = nonEditorText.indexOf(cleanName, idx)) !== -1) {
          hits++;
          idx += cleanName.length;
        }
        count += hits;
      }
    }
    return count;
  }

  async function waitForAttachmentReady(input, maxMs = 2800) {
    const scope = composerAttachmentScope(input);
    const deadline = Date.now() + maxMs;
    while (Date.now() < deadline) {
      const busy = queryIn(scope, '[aria-busy="true"], [role="progressbar"], mat-progress-spinner, .loading-spinner').some(visible);
      if (!busy) return;
      await new Promise(resolve => setTimeout(resolve, 250));
    }
  }

  async function waitForAttachmentIncrease(input, beforeCount, expectedNames, maxMs = 1400) {
    const deadline = Date.now() + maxMs;
    while (Date.now() < deadline) {
      const cur = countAttachmentPreviews(input, expectedNames);
      if (cur > beforeCount) return cur;
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    return countAttachmentPreviews(input, expectedNames);
  }

  function findFileInputs(input, preferNonImageOnly) {
    const scope = composerAttachmentScope(input);
    const scoped = queryIn(scope, 'input[type="file"]');
    const all = query('input[type="file"]');
    const seen = new Set();
    const ordered = [];
    for (const el of [...scoped, ...all]) {
      if (!el || seen.has(el)) continue;
      seen.add(el);
      ordered.push(el);
    }
    const score = el => {
      const inScope = scoped.includes(el) ? 10 : 0;
      const accept = (el.getAttribute('accept') || '').toLowerCase();
      if (preferNonImageOnly) {
        const general = (!accept || accept.includes('*') || accept.includes('pdf') || !accept.startsWith('image/')) ? 5 : 0;
        return inScope + general;
      }
      const imgOk = (!accept || accept.includes('image') || accept.includes('*')) ? 5 : 0;
      return inScope + imgOk;
    };
    return ordered.sort((a, b) => score(b) - score(a));
  }

  function injectIntoFileInput(targetInput, files) {
    // 先清空 value 並重置 React 的 _valueTracker，避免沿用分頁重傳同名檔案時被框架判定為未變更而略過
    try {
      const valueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
      if (valueSetter) valueSetter.call(targetInput, '');
      else targetInput.value = '';
      targetInput._valueTracker?.setValue?.('__resonance_reset_' + Date.now());
    } catch {}
    const dt = new DataTransfer();
    for (const file of files) dt.items.add(file);
    try {
      const filesSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'files')?.set;
      if (filesSetter) filesSetter.call(targetInput, dt.files);
      else targetInput.files = dt.files;
      targetInput.dispatchEvent(new Event('input', {bubbles: true, composed: true}));
      targetInput.dispatchEvent(new Event('change', {bubbles: true, composed: true}));
      return true;
    } catch {
      return false;
    }
  }

  async function attachImages(input, images) {
    if (!Array.isArray(images) || !images.length) return;
    const files = images.map(dataUrlToFile);
    const names = files.map(f => f.name);
    const beforeCount = countAttachmentPreviews(input, names);
    const dt = new DataTransfer();
    for (const file of files) dt.items.add(file);

    // 方式 1：優先模擬剪貼簿貼上圖片（ChatGPT、Claude、Gemini 均支援）
    input.focus();
    try {
      const pasteEvent = new ClipboardEvent('paste', {
        bubbles: true, cancelable: true, clipboardData: dt
      });
      input.dispatchEvent(pasteEvent);
    } catch {}
    let afterCount = await waitForAttachmentIncrease(input, beforeCount, names, 1200);

    // 方式 2：若尚未出現預覽，依序嘗試頁面上的 <input type="file"> 注入圖片
    if (afterCount <= beforeCount) {
      for (const targetInput of findFileInputs(input, false)) {
        if (!injectIntoFileInput(targetInput, files)) continue;
        afterCount = await waitForAttachmentIncrease(input, beforeCount, names, 1200);
        if (afterCount > beforeCount) break;
      }
    }
    await waitForAttachmentReady(input, 2000);
    await new Promise(resolve => setTimeout(resolve, 400));
  }

  async function attachFiles(input, rawFiles) {
    if (!Array.isArray(rawFiles) || !rawFiles.length) return {uploaded: true, method: 'none'};
    const files = rawFiles.map(dataUrlToFile);
    const names = files.map(f => f.name);
    // 重要：beforeCount 與 afterCount 必須使用完全相同的 expectedNames 基準，杜絕舊對話檔名造成的假陽性誤判！
    const beforeCount = countAttachmentPreviews(input, names);
    const candidates = findFileInputs(input, true);
    let method = 'none';
    let afterCount = beforeCount;

    // 方式 1（一般文件首選）：依序嘗試輸入區附近可用的 <input type="file">（注入前會強制清空 value）
    for (const targetInput of candidates) {
      if (!injectIntoFileInput(targetInput, files)) continue;
      method = 'file-input';
      afterCount = await waitForAttachmentIncrease(input, beforeCount, names, 1500);
      if (afterCount > beforeCount) break;
    }

    // 方式 2（備援）：依序對輸入區外殼（Gemini 的 input-area-v2 / Claude 的 fieldset）→ 輸入框 → 文件主體單點試探拖放；
    // 每次試探後立刻檢查預覽數是否增加，一成功就 break，確保 Gemini/Claude 真正掛上檔案且絕不重複多份！
    if (afterCount <= beforeCount) {
      const scope = composerAttachmentScope(input);
      const dropTargets = [scope, input, document.querySelector('main') || document.body]
        .filter((el, idx, arr) => el && arr.indexOf(el) === idx);
      for (const dropTarget of dropTargets) {
        const dtDrop = new DataTransfer();
        for (const file of files) dtDrop.items.add(file);
        try {
          dropTarget.dispatchEvent(new DragEvent('dragenter', {bubbles: true, cancelable: true, dataTransfer: dtDrop}));
          dropTarget.dispatchEvent(new DragEvent('dragover', {bubbles: true, cancelable: true, dataTransfer: dtDrop}));
          dropTarget.dispatchEvent(new DragEvent('drop', {bubbles: true, cancelable: true, dataTransfer: dtDrop}));
          method = dropTarget === scope ? 'drop-scope' : (dropTarget === input ? 'drop-input' : 'drop-main');
        } catch {}
        afterCount = await waitForAttachmentIncrease(input, beforeCount, names, 1500);
        if (afterCount > beforeCount) break;
      }
    }

    // 方式 3（備援）：前兩種皆未見預覽才模擬剪貼簿貼上（Claude ProseMirror 支援貼上純文字檔為附件卡）
    if (afterCount <= beforeCount) {
      input.focus();
      const dtPaste = new DataTransfer();
      for (const file of files) dtPaste.items.add(file);
      try {
        input.dispatchEvent(new ClipboardEvent('paste', {bubbles: true, cancelable: true, clipboardData: dtPaste}));
        method = 'paste';
      } catch {}
      afterCount = await waitForAttachmentIncrease(input, beforeCount, names, 1400);
    }

    if (afterCount > beforeCount) {
      await waitForAttachmentReady(input, 2800);
    }
    await new Promise(resolve => setTimeout(resolve, 450));
    afterCount = countAttachmentPreviews(input, names);
    return {
      uploaded: afterCount > beforeCount,
      method,
      inputCount: candidates.length,
      previewBefore: beforeCount,
      previewAfter: afterCount,
      files: files.map(f => ({name: f.name, size: f.size}))
    };
  }

  async function send(m) {
    const original = prepare().path;
    let input = composer().element;
    const hasImages = Array.isArray(m.images) && m.images.length > 0;
    const hasFiles = Array.isArray(m.files) && m.files.length > 0;
    let attachInfo = null;
    if (hasFiles) {
      attachInfo = await attachFiles(input, m.files);
      input = composer().element || input;
    }
    if (hasImages) {
      await attachImages(input, m.images);
      input = composer().element || input;
    }
    // 若網頁未偵測到新的檔案預覽，且前端有提供純文字檔最新版備援內容，自動併入提示詞確保 AI 讀到最新版
    let effectivePrompt = m.prompt;
    if (hasFiles && attachInfo && !attachInfo.uploaded && typeof m.fileFallbackText === 'string' && m.fileFallbackText.trim()) {
      effectivePrompt = m.prompt + '\n\n' + m.fileFallbackText.trim();
      attachInfo.usedTextFallback = true;
    }
    const insertMethod = insertPrompt(input, effectivePrompt, m.job);
    if (!insertMethod) {
      throw Error('無法填入提示詞，請手動接管');
    }
    let sawInput = false;
    let sawEmpty = false;
    let sawButton = false;
    let repairedOnce = false;
    const expected = normal(effectivePrompt);
    const maxLoops = hasFiles ? 150 : hasImages ? 90 : 40;
    for (let i = 0; i < maxLoops; i++) {
      await new Promise(resolve => setTimeout(resolve, 150));
      if (path() !== original) throw Error('[CONVERSATION_CHANGED] 填入後對話網址改變，已暫停送出');
      // React / 框架可能會在輸入後替換編輯器節點
      const found = composer();
      if (found.ambiguous) throw Error('[COMPOSER_AMBIGUOUS] 填入後出現多個輸入框，已暫停送出');
      const currentInput = found.element;
      if (!currentInput || !currentInput.isConnected) continue;
      sawInput = true;
      const actual = normal(inputText(currentInput));
      if (!actual) { sawEmpty = true; continue; }
      if (!textMatchesPrompt(actual, expected, m.job, effectivePrompt)) {
        // 若編輯器在第一個 tick 非同步改寫內容，自動改換方式重填一次
        if (!repairedOnce && currentInput.tagName !== 'TEXTAREA') {
          repairedOnce = true;
          clearInput(currentInput);
          if (insertMethod !== 'paste') insertViaPaste(currentInput, effectivePrompt);
          else insertAsParagraphs(currentInput, effectivePrompt);
          continue;
        }
        const plainLen = normal(stripMarkdownSyntax(effectivePrompt)).length;
        const innerLen = normal(currentInput.innerText || '').length;
        const rawLen = normal(editableRawText(currentInput)).length;
        throw Error('[INPUT_TEXT_CHANGED] 填入後內容核對不符（預期 ' + expected.length + '/純文 ' + plainLen + '，實際 inner=' + innerLen + '/raw=' + rawLen + '，方法:' + insertMethod + '，子節點:' + (currentInput.children?.length || 0) + '，含識別碼:' + (m.job ? actual.includes(m.job) : true) + '，頭段：「' + actual.slice(0, 22) + '」，尾段：「' + actual.slice(-18) + '」）');
      }
      sawEmpty = false;
      const button = first(config.send) || currentInput.form?.querySelector('button[type="submit"],input[type="submit"]');
      sawButton = Boolean(button);
      if (button && !button.disabled && button.getAttribute('aria-disabled') !== 'true' && !first(config.stop)) {
        button.click();
        const submitted = await confirmSubmitted(m);
        return attachInfo ? {...submitted, diagnostic: {attach: attachInfo}} : submitted;
      }
    }
    if (!sawInput) throw Error('[COMPOSER_MISSING] 填入後輸入框消失，已暫停送出');
    if (sawEmpty) throw Error('[INPUT_VALUE_RESET] 頁面將填入內容清空，已暫停送出');
    if (sawButton || first(config.stop)) throw Error('[SEND_DISABLED] 送出按鈕尚未啟用，提示詞已留在輸入框');

    const liveInput = composer().element;
    if (path() !== original || !liveInput || !textMatchesPrompt(normal(inputText(liveInput)), expected, m.job, effectivePrompt)) {
      throw Error('[INPUT_TEXT_CHANGED] 送出前內容再次改變，已暫停送出');
    }
    liveInput.focus();
    if (liveInput.form && typeof liveInput.form.requestSubmit === 'function') {
      liveInput.form.requestSubmit();
    } else {
      liveInput.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'Enter', code: 'Enter', keyCode: 13, which: 13,
        bubbles: true, cancelable: true, composed: true
      }));
      liveInput.dispatchEvent(new KeyboardEvent('keyup', {
        key: 'Enter', code: 'Enter', keyCode: 13, which: 13,
        bubbles: true, cancelable: true, composed: true
      }));
    }
    const submitted = await confirmSubmitted(m);
    return attachInfo ? {...submitted, diagnostic: {attach: attachInfo}} : submitted;
  }

  function completed(answer, anchor) {
    let group = answer;
    while (group && group !== document.body && !containsCrossingShadow(group, anchor)) {
      for (const selector of config.complete) {
        const matches = queryIn(group, selector);
        // 排除位於程式碼區塊、表格或正文區內部的複製按鈕（例如 ChatGPT 表格右上角複製鍵），避免生成到一半就誤判完成！
        if (matches.some(btn => visible(btn) && !btn.closest?.('pre, code, table, .markdown, .prose'))) {
          return true;
        }
      }
      group = parentCrossingShadow(group);
    }
    return false;
  }

  function listAfter(selectors, userTurn, job) {
    for (const selector of selectors) {
      const found = query(selector).filter(el =>
        visible(el) && isAfter(userTurn, el) && !isUserTurnNode(el, userTurn) && !isFooterOrDisclaimer(el) && !hasJobInRoots(el, job)
      );
      if (found.length) return found;
    }
    return [];
  }

  function poll(m) {
    const route = path();
    const isProvisional = p => !p || /\/c\/local[-:%]/i.test(p) || /\/project\/?$/i.test(p) || /^\/new\/?$/i.test(p);
    if (m.bound && !isProvisional(m.bound) && route !== m.bound) {
      throw Error('分頁切換了對話，請回到原對話後繼續讀回（原：' + m.bound + '，現：' + (route || '/') + '）');
    }
    const rawUsers = list(config.user);
    // 嵌套與空動作列去重：避免同一則使用者訊息的子節點（如 user-message-actions）被誤認為「本回合後出現了另一則訊息」
    const users = rawUsers.filter(el => {
      if (rawUsers.some(other => other !== el && containsCrossingShadow(other, el))) return false;
      const txt = normal(el.innerText || el.textContent || '');
      return txt.length > 0;
    });
    let anchor = users.at(-1);
    let anchorMode = 'selector';
    if (!anchor || !hasJob(anchor, m.job)) {
      const jobUserIdx = users.findLastIndex ? users.findLastIndex(el => hasJob(el, m.job))
        : (() => { for (let i = users.length - 1; i >= 0; i--) if (hasJob(users[i], m.job)) return i; return -1; })();
      if (jobUserIdx >= 0) {
        const jobUser = users[jobUserIdx];
        const laterRealUsers = users.slice(jobUserIdx + 1).filter(el =>
          !containsCrossingShadow(jobUser, el) && !containsCrossingShadow(el, jobUser) &&
          !isFooterOrDisclaimer(el) && normal(el.innerText || el.textContent || '').length > 0
        );
        if (laterRealUsers.length > 0) {
          throw Error('本回合後出現了另一則訊息，請手動接管');
        }
        anchor = jobUser;
      } else {
        const fallbackAnchor = findUserAnchorByJob(m.job);
        if (fallbackAnchor) {
          anchor = fallbackAnchor;
          anchorMode = 'job-fallback';
        } else {
          const rawUserCount = config.user.reduce((sum, s) => sum + query(s).length, 0);
          const articleCount = query('article').length;
          const mainHasJob = hasJobInRoots(document.querySelector('main') || document.body, m.job);
          return {
            state: 'waiting',
            path: route,
            reason: 'user-message-not-found',
            diagnostic: {
              phase: 'no-user-anchor',
              path: route || '/',
              userCount: users.length,
              rawUserCount,
              articleCount,
              mainHasJob,
              dom: inspectDom(m.job)
            }
          };
        }
      }
    }
    const promptNorm = typeof m.promptNorm === 'string' ? m.promptNorm : '';
    const userTurn = liftToUserTurn(anchor);
    let followingAnswers = listAfter(config.answers, userTurn, m.job);
    let answerMode = 'selector';
    if (!followingAnswers.length) {
      followingAnswers = findFallbackAnswersAfter(userTurn, m.job, promptNorm);
      answerMode = 'fallback';
    }
    const nonEmptyAnswers = followingAnswers.filter(el => {
      if (isFooterOrDisclaimer(el) || isUserTurnNode(el, userTurn)) return false;
      const t = extractText(el);
      if (t.length > 0 && !isDisclaimerText(t) && !isResonancePromptText(t, promptNorm)) return true;
      const md = collectAnswerMedia(el);
      if (md.images.length > 0 || md.pendingCount > 0) return true;
      const fi = collectAnswerFiles(el);
      return fi.files.length > 0;
    });
    // 去嵌套重複：若多個節點彼此包含，僅保留最外層容器；若同一回合被拆成多個並列回答區塊，依序全部合併以免漏抓前段！
    const distinctAnswers = nonEmptyAnswers.filter(el =>
      !nonEmptyAnswers.some(other => other !== el && containsCrossingShadow(other, el))
    );
    const answer = distinctAnswers.at(-1) || followingAnswers.filter(el => !isFooterOrDisclaimer(el) && !isUserTurnNode(el, userTurn)).at(-1);
    if (!answer) {
      if (first(config.stop)) {
        return {
          state: 'generating',
          path: route,
          diagnostic: {phase: 'generating-no-answer', path: route || '/', anchorMode, userCount: users.length}
        };
      }
      return {
        state: 'waiting',
        path: route,
        reason: 'response-not-found',
        diagnostic: {phase: 'no-answer', path: route || '/', anchorMode, userCount: users.length, answerCount: 0}
      };
    }
    const textParts = [];
    const seenPartNorms = new Set();
    const targets = distinctAnswers.length ? distinctAnswers : [answer];
    for (const targetEl of targets) {
      const partRaw = extractText(targetEl);
      if (!partRaw || isDisclaimerText(partRaw) || isResonancePromptText(partRaw, promptNorm)) continue;
      const partNorm = normal(partRaw);
      if (!partNorm || seenPartNorms.has(partNorm)) continue;
      seenPartNorms.add(partNorm);
      textParts.push(partRaw);
    }
    const text = textParts.join('\n\n').trim();
    const answerScope = findAnswerContainer(answer);
    const media = collectAnswerMedia(answer);
    const fileInfo = collectAnswerFilesFromTargets(targets);
    const hasComplete = completed(answerScope || answer, userTurn);
    const anyStreaming = targets.some(el => isStreaming(findAnswerContainer(el) || el));
    if (anyStreaming || media.pendingCount > 0 || isImageGeneratingInScope(answerScope, hasComplete)) {
      return {
        state: 'generating',
        path: route,
        diagnostic: {
          phase: media.pendingCount > 0 ? 'image-loading' : (isImageGeneratingInScope(answerScope, hasComplete) ? 'image-generating' : 'streaming'),
          path: route || '/', anchorMode, answerMode,
          textLen: text.length,
          imageCount: media.images.length,
          fileCount: fileInfo.files.length,
          pendingImages: media.pendingCount
        }
      };
    }
    if (!text && media.images.length === 0 && fileInfo.files.length === 0) {
      return {
        state: 'waiting',
        path: route,
        reason: 'response-not-found',
        diagnostic: {phase: 'empty-answer', path: route || '/', anchorMode, answerMode, answerCount: followingAnswers.length}
      };
    }
    const extraDiag = (answerMode === 'fallback' || users.length === 0)
      ? (() => {
          const dom = inspectDom(m.job);
          return {
            userTag: userTurn?.tagName?.toLowerCase(),
            ansTag: answer?.tagName?.toLowerCase(),
            testIds: (dom.testIds || []).slice(0, 12),
            dataKeys: (dom.dataKeys || []).slice(0, 12)
          };
        })()
      : undefined;
    return {
      state: 'candidate',
      path: route,
      text,
      imageCount: media.images.length,
      imageSignature: media.signature,
      fileCount: fileInfo.files.length,
      fileSignature: fileInfo.signature,
      completeSignal: hasComplete,
      reason: hasComplete ? undefined : 'completion-not-found',
      diagnostic: {
        phase: hasComplete ? 'candidate-signal' : 'candidate-fallback',
        path: route || '/',
        anchorMode,
        answerMode,
        textLen: text.length,
        imageCount: media.images.length,
        fileCount: fileInfo.files.length,
        answerCount: followingAnswers.length,
        distinctCount: distinctAnswers.length,
        preview: text.slice(0, 24),
        ...(extraDiag ? {domSummary: extraDiag} : {})
      }
    };
  }

  async function captureImagesForJob(m) {
    const users = list(config.user);
    let anchor = users.at(-1);
    if (!anchor || !hasJob(anchor, m.job)) {
      anchor = findUserAnchorByJob(m.job);
    }
    if (!anchor) return {images: []};
    const userTurn = liftToUserTurn(anchor);
    let followingAnswers = listAfter(config.answers, userTurn, m.job);
    if (!followingAnswers.length) followingAnswers = findFallbackAnswersAfter(userTurn, m.job);
    const withMedia = followingAnswers.filter(el => collectAnswerMedia(el).images.length > 0);
    const answer = withMedia.at(-1) || followingAnswers.at(-1);
    if (!answer) return {images: []};
    return await captureAnswerImages(answer);
  }

  async function captureFilesForJob(m) {
    const users = list(config.user);
    let anchor = users.at(-1);
    if (!anchor || !hasJob(anchor, m.job)) {
      anchor = findUserAnchorByJob(m.job);
    }
    if (!anchor) return {files: []};
    const userTurn = liftToUserTurn(anchor);
    let followingAnswers = listAfter(config.answers, userTurn, m.job);
    if (!followingAnswers.length) followingAnswers = findFallbackAnswersAfter(userTurn, m.job);
    if (!followingAnswers.length) return {files: []};
    return await captureAnswerFiles(followingAnswers, m.job);
  }

  try {
    let result;
    if (m.action === 'prepare') result = prepare();
    else if (m.action === 'probe') {
      const found = composer();
      const nonChatPatterns = {
        'claude.ai': /^\/(?:artifact|artifacts|public|share|settings|login|auth|pricing|download|docs|recents|upgrade|logout|oauth)(?:\/|$)/i,
        'chatgpt.com': /^\/(?:share|auth|pricing|admin|settings|codex|sora|library|apps)(?:\/|$)/i,
        'gemini.google.com': /^(?:\/u\/\d+)?\/(?:share|faq|updates|extensions|settings|saved-info|gems\/view)(?:\/|$)/i,
        'aistudio.google.com': /^\/(?:apikey|api-keys|usage|billing|plan_information|library|live|apps|settings|login|auth)(?:\/|$)/i
      };
      const defaultNonChatRe = /^\/(?:share|login|signin|signup|auth|oauth|pricing|settings|account|privacy|terms|download|docs|logout)(?:\/|$)/i;
      const rawPath = location.pathname || '/';
      const nonChatPage = Boolean(!found.element && (nonChatPatterns[host] || defaultNonChatRe).test(rawPath));
      let diagnostic;
      if (!found.element) {
        const editables = query('textarea, [contenteditable], [role="textbox"]')
          .filter(visible)
          .slice(0, 6)
          .map(el => ({
            tag: el.tagName.toLowerCase(),
            ce: el.getAttribute?.('contenteditable') ?? undefined,
            role: el.getAttribute?.('role') || undefined,
            cls: typeof el.className === 'string' ? el.className.trim().slice(0, 50) : undefined,
            aria: (el.getAttribute?.('aria-label') || el.getAttribute?.('placeholder') || '').slice(0, 30) || undefined
          }));
        diagnostic = {
          path: rawPath,
          title: (document.title || '').slice(0, 40),
          ambiguous: Boolean(found.ambiguous),
          nonChatPage,
          selector: found.selector,
          shadowRoots: Math.max(0, getRoots(document).length - 1),
          editables
        };
      }
      let currentPath = '';
      try { currentPath = path(); } catch {}
      result = {
        ready: Boolean(found.element),
        busy: Boolean(first(config.stop)),
        path: currentPath,
        nonChatPage,
        editorSelector: found.selector,
        ambiguous: Boolean(found.ambiguous),
        diagnostic
      };
    }
    else if (m.action === 'send') result = await send(m);
    else if (m.action === 'poll') result = poll(m);
    else if (m.action === 'captureImages') result = await captureImagesForJob(m);
    else if (m.action === 'captureFiles') result = await captureFilesForJob(m);
    else if (m.action === 'clickFileChip') result = clickFileChipForJob(m);
    else if (m.action === 'fetchBlobUrl') result = await fetchBlobUrlInPage(m);
    else if (m.action === 'recover') {
      const latest = list(config.user).at(-1);
      const matched = Boolean((latest && hasJob(latest, m.job)) || findUserAnchorByJob(m.job));
      result = {matched, path: path()};
    }
    else throw Error('未知操作');
    return {...result, origin: location.origin};
  } catch (error) {
    return {error: error.message, origin: location.origin};
  }
}
