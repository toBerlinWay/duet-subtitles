// Capture the project page (docs/index.html) in every language, desktop and phone, for review.
// Usage: node page-shots.js [out dir]      (default: .impeccable/review)
// Output: <out>/desktop.png and mobile.png (Simplified Chinese), plus page-<lang>-desktop.png / page-<lang>-mobile.png
'use strict';
const fs = require('fs');
const path = require('path');
const { launch, sleep } = require('./pipe-chrome');

const root = path.join(__dirname, '..', '..');
const out = path.resolve(process.argv[2] || path.join(root, '.impeccable', 'review'));
const LANGS = ['en', 'zh-CN', 'zh-TW', 'ja', 'ko', 'de', 'fr', 'es', 'pt-BR'];
const SIZES = [['desktop', 1440, 900], ['mobile', 390, 844]];
const url = (lang) => 'file:///' + path.join(root, 'docs', 'index.html').replace(/\\/g, '/') + '?lang=' + lang;

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await launch(null, { profile: process.env.RENDER_PROFILE || 'aux' });
  try {
    const page = await b.newPage('about:blank');
    await page.send('Emulation.setScrollbarsHidden', { hidden: true }).catch(() => {});
    for (const [name, w, h] of SIZES) {
      await page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: name === 'mobile' });
      for (const lang of LANGS) {
        await page.send('Page.navigate', { url: url(lang) });
        await sleep(1200);
        await page.evaluate('document.fonts.ready.then(() => true)').catch(() => {});
        // lazy images: scroll through the page once so every plate is loaded
        const full = await page.evaluate('document.documentElement.scrollHeight');
        for (let y = 0; y < full; y += h) { await page.evaluate(`window.scrollTo(0, ${y})`); await sleep(120); }
        await page.evaluate('window.scrollTo(0, 0)');
        await sleep(700);
        const height = await page.evaluate('document.documentElement.scrollHeight');
        const shot = await page.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height, scale: 1 } });
        const file = path.join(out, `page-${lang}-${name}.png`);
        fs.writeFileSync(file, Buffer.from(shot.data, 'base64'));
        if (lang === 'zh-CN') fs.copyFileSync(file, path.join(out, `${name}.png`));
        console.log('saved', path.basename(file), w + 'x' + height);
      }
    }
  } finally {
    await b.close();
  }
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
