// Render an SVG or HTML file to PNG with a headless Chrome (transparent background).
// Usage: node render.js <input.svg|.html> <output.png> <width> <height> [scale]
//   The page is laid out at width x height CSS pixels and saved at width*scale x height*scale.
'use strict';
const fs = require('fs');
const path = require('path');
const { launch, sleep } = require('./pipe-chrome');

const [input, output, w, h, scaleArg] = process.argv.slice(2);
const width = Number(w);
const height = Number(h);
const scale = Number(scaleArg || 1);

(async () => {
  // RENDER_PROFILE lets a second render run while another one (e.g. make-shots.js) is busy
  const b = await launch(null, { profile: process.env.RENDER_PROFILE || 'aux' });
  try {
    const page = await b.newPage('about:blank');
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await page.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
    await page.send('Emulation.setScrollbarsHidden', { hidden: true }).catch(() => {});
    const [file, query] = input.split('?');
    const url = 'file:///' + path.resolve(file).replace(/\\/g, '/') + (query ? '?' + query : '');
    await page.send('Page.navigate', { url });
    await sleep(800);
    await page.evaluate('document.fonts ? document.fonts.ready.then(() => true) : true').catch(() => {});
    // An SVG opened directly is drawn at its own size; stretch it to the viewport.
    if (/\.svg$/i.test(file)) await page.evaluate(`(() => { const s = document.documentElement; s.setAttribute('width', '${width}'); s.setAttribute('height', '${height}'); return true; })()`);
    await sleep(200);
    // the output's extension picks the format; .webp / .jpg are for the web page (smaller files)
    const format = /\.webp$/i.test(output) ? 'webp' : /\.jpe?g$/i.test(output) ? 'jpeg' : 'png';
    const shot = await page.send('Page.captureScreenshot', Object.assign({ format, clip: { x: 0, y: 0, width, height, scale } }, format === 'png' ? {} : { quality: 82 }));
    fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
    fs.writeFileSync(output, Buffer.from(shot.data, 'base64'));
    console.log('saved', output, width * scale + 'x' + height * scale);
  } finally {
    await b.close();
  }
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
