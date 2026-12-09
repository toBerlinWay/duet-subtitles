// The toolbar popup: an on/off switch and a short how-to. Settings live in chrome.storage.sync under "settings",
// the same object the page uses; only "enabled" is changed here.
(async () => {
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = chrome.i18n.getMessage(el.dataset.i18n);
  document.getElementById('ver').textContent = 'v' + chrome.runtime.getManifest().version;
  const sw = document.getElementById('enabled');
  const { settings = {} } = await chrome.storage.sync.get('settings');
  const draw = (on) => { sw.classList.toggle('on', on); sw.setAttribute('aria-checked', on ? 'true' : 'false'); };
  draw(settings.enabled !== false);
  sw.addEventListener('click', async (e) => {
    e.preventDefault();
    const { settings: now = {} } = await chrome.storage.sync.get('settings');
    const next = { ...now, enabled: now.enabled === false, rev: Date.now() };
    await chrome.storage.sync.set({ settings: next });
    draw(next.enabled);
  });
})();
