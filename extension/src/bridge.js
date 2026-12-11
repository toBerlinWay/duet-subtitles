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
  // The menus on the page use the popup's engraved birds and serif. Only this world knows the extension's URL,
  // so the font and the image addresses are declared on the page here; page.js's shadow root picks them up.
  const url = (f) => chrome.runtime.getURL('popup/' + f);
  const assets = document.createElement('style');
  assets.id = 'duet-assets';
  assets.textContent = '@font-face { font-family: "Duet Serif"; src: url("' + url('old-standard-400-italic.woff2') + '") format("woff2"); font-style: italic; font-weight: 400; font-display: swap; }\n'
    + '#dual-subs-host { --duet-birds: url("' + url('birds-ink.webp') + '"); }';
  (document.head || document.documentElement).append(assets);
  // The popup asks whether Duet is running in this tab (a tab opened before installing it needs a reload).
  chrome.runtime.onMessage.addListener((msg, sender, reply) => { if (msg && msg.duet === 'ping') reply(true); });
  load();
})();
