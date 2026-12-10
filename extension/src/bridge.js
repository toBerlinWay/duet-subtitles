/*
 * Runs in the extension's own (isolated) world on YouTube pages. Its only job: keep the settings in
 * chrome.storage.sync and pass them to page.js, which runs in the page itself and cannot use chrome.storage.
 * Both sides talk through DOM events carrying JSON strings.
 */
(() => {
  'use strict';
  const KEY = 'settings';
  const send = (value) => document.dispatchEvent(new CustomEvent('dualsubs:settings', { detail: JSON.stringify(value || {}) }));
  const load = () => chrome.storage.sync.get(KEY).then((r) => send(r[KEY])).catch(() => {});

  document.addEventListener('dualsubs:hello', load);
  document.addEventListener('dualsubs:save', (e) => {
    try { chrome.storage.sync.set({ [KEY]: JSON.parse(e.detail) }); } catch (err) { /* ignore */ }
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync' && changes[KEY]) send(changes[KEY].newValue);
  });
  // The popup asks whether Duet is running in this tab (a tab opened before installing it needs a reload).
  chrome.runtime.onMessage.addListener((msg, sender, reply) => { if (msg && msg.duet === 'ping') reply(true); });
  load();
})();
