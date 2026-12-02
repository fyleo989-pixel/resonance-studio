(() => {
  if (window.top !== window) return;
  const actions = new Set(['hello','diagnostics','open','focus','probe','send','poll']);
  window.addEventListener('message', async event => {
    const m = event.data;
    if (event.source !== window || event.origin !== location.origin ||
        m?.channel !== 'resonance:request' || !actions.has(m.action) ||
        typeof m.id !== 'string' || m.id.length > 80) return;
    const request = {action:m.action,ai:m.ai,workspace:m.workspace,job:m.job,prompt:m.prompt,recoveryTabId:m.recoveryTabId};
    try {
      const result = await chrome.runtime.sendMessage(request);
      window.postMessage({channel:'resonance:response',id:m.id,
        result:result?.result,error:result?.error},location.origin);
    } catch {
      window.postMessage({channel:'resonance:response',id:m.id,
        error:'連接器已更新，請重新整理共鳴網站。'},location.origin);
    }
  });
})();

