// Capture the "where YouTube cuts, and where Duet cuts" section of the project page for the README.
// Usage: node work/readme/capture-compare.js        Output: .github/readme/compare-en.webp, compare-zh.webp
'use strict';
const fs = require('fs');
const path = require('path');
const { launch, sleep } = require('../tests/pipe-chrome');

const root = path.join(__dirname, '..', '..');
const page = (lang) => 'file:///' + path.join(root, 'docs', 'index.html').replace(/\\/g, '/') + '?lang=' + lang;

(async () => {
  const b = await launch(null, { profile: process.env.RENDER_PROFILE || 'aux' });
  try {
    const p = await b.newPage('about:blank');
    await p.send('Emulation.setDeviceMetricsOverride', { width: 1040, height: 1200, deviceScaleFactor: 2, mobile: false });
    await p.send('Emulation.setScrollbarsHidden', { hidden: true }).catch(() => {});
    for (const [lang, name] of [['en', 'en'], ['zh-CN', 'zh']]) {
      await p.send('Page.navigate', { url: page(lang) });
      await sleep(2500);
      await p.evaluate('document.fonts.ready.then(() => true)');
      // the section's own heading and text are already in the README, so keep only the two score examples
      const clip = await p.evaluate(`(() => {
        const s = document.getElementById('compare');
        s.scrollIntoView();
        const box = s.getBoundingClientRect();
        const h2 = s.querySelector('h2'), intro = h2 && h2.nextElementSibling;
        const top = (intro || h2).getBoundingClientRect().bottom + 24;
        return { x: box.left + 16, y: top + window.scrollY, width: box.width - 32, height: box.bottom - top - 40, scale: 1 };
      })()`);
      await p.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 241, g: 240, b: 247, a: 1 } });
      const { data } = await p.send('Page.captureScreenshot', { format: 'webp', quality: 88, clip, captureBeyondViewport: true });
      fs.writeFileSync(path.join(root, '.github', 'readme', 'compare-' + name + '.webp'), Buffer.from(data, 'base64'));
      console.log('saved compare-' + name + '.webp', Math.round(clip.width) + 'x' + Math.round(clip.height));
    }
  } finally { await b.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
