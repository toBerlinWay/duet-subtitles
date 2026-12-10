// The toolbar popup: an on/off switch, a short how-to and, on a YouTube tab opened before Duet was installed,
// a button to reload it. Settings live in chrome.storage.sync under "settings", the same object the page uses;
// only "enabled" is changed here.
(async () => {
  document.documentElement.lang = chrome.i18n.getUILanguage();
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = chrome.i18n.getMessage(el.dataset.i18n);
  document.getElementById('ver').textContent = 'v' + chrome.runtime.getManifest().version;

  // two voices of notes: [x, height above the line]; stems up for the upper voice, down for the lower one
  const NS = 'http://www.w3.org/2000/svg';
  const draw = (g, notes, y, up) => {
    for (const [x, dy] of notes) {
      const cy = y - dy;
      const e = document.createElementNS(NS, 'ellipse');
      Object.entries({ cx: x, cy, rx: 4.4, ry: 3.1, transform: `rotate(-22 ${x} ${cy})` }).forEach(([k, v]) => e.setAttribute(k, v));
      const l = document.createElementNS(NS, 'line');
      const sx = up ? x + 4 : x - 4;
      Object.entries({ x1: sx, y1: cy, x2: sx, y2: up ? cy - 14 : cy + 14 }).forEach(([k, v]) => l.setAttribute(k, v));
      g.append(e, l);
    }
  };
  draw(document.getElementById('vo'), [[34, 0], [58, 4], [80, 0], [104, 7], [128, 3], [152, 0], [178, 5], [202, 2], [228, 6], [248, 0]], 18, true);
  draw(document.getElementById('vt'), [[40, -2], [70, 2], [96, -3], [124, 0], [150, 3], [176, -1], [206, 2], [238, -2]], 44, false);

  const sw = document.getElementById('enabled');
  const { settings = {} } = await chrome.storage.sync.get('settings');
  const show = (on) => sw.setAttribute('aria-checked', on ? 'true' : 'false');
  show(settings.enabled !== false);
  sw.addEventListener('click', async () => {
    const { settings: now = {} } = await chrome.storage.sync.get('settings');
    const next = { ...now, enabled: now.enabled === false, rev: Date.now() };
    await chrome.storage.sync.set({ settings: next });
    show(next.enabled);
  });

  // A YouTube tab that was open before Duet was installed (or updated) has no Duet in it until it is reloaded.
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && /^https:\/\/www\.youtube\.com\//.test(tab.url || '')) {
    let here = false;
    try { here = !!(await chrome.tabs.sendMessage(tab.id, { duet: 'ping' })); } catch (e) { here = false; }
    if (!here) {
      document.getElementById('reload').hidden = false;
      document.getElementById('reloadBtn').addEventListener('click', () => { chrome.tabs.reload(tab.id); window.close(); });
    }
  }
})();
