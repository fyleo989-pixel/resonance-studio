(() => {
  if (window.top !== window) return;
  const actions = new Set(['hello','diagnostics','listTabs','open','focus','focusSelf','probe','send','poll','fetchUrl','apiChat']);
  window.addEventListener('message', async event => {
    const m = event.data;
    if (event.source !== window || event.origin !== location.origin ||
        m?.channel !== 'resonance:request' || !actions.has(m.action) ||
        typeof m.id !== 'string' || m.id.length > 80) return;
    const request = {
      action: m.action,
      ai: m.ai,
      workspace: m.workspace,
      job: m.job,
      prompt: m.prompt,
      url: typeof m.url === 'string' ? m.url : undefined,
      resumeUrl: typeof m.resumeUrl === 'string' ? m.resumeUrl : undefined,
      resetTab: Boolean(m.resetTab),
      pinnedTabId: Number.isInteger(m.pinnedTabId) ? m.pinnedTabId : undefined,
      images: Array.isArray(m.images) ? m.images : undefined,
      files: Array.isArray(m.files) ? m.files : undefined,
      apiKey: typeof m.apiKey === 'string' ? m.apiKey : undefined,
      model: typeof m.model === 'string' ? m.model : undefined,
      apiMessages: Array.isArray(m.apiMessages) ? m.apiMessages : undefined,
      systemPrompt: typeof m.systemPrompt === 'string' ? m.systemPrompt : undefined,
      recoveryTabId: Number.isInteger(m.recoveryTabId) ? m.recoveryTabId : undefined
    };
    try {
      const result = await chrome.runtime.sendMessage(request);
      window.postMessage({
        channel: 'resonance:response',
        id: m.id,
        result: result?.result,
        error: result?.error
      }, location.origin);
    } catch (error) {
      const msg = String(error?.message || error || '');
      const friendly = /Extension context invalidated|Receiving end does not exist/i.test(msg)
        ? '連接器已更新或重新載入，請重新整理共鳴網站。'
        : '連接器通訊失敗：' + (msg || '未知錯誤');
      window.postMessage({
        channel: 'resonance:response',
        id: m.id,
        error: friendly
      }, location.origin);
    }
  });
})();
