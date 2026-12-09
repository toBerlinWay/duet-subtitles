// Measure an image: the main colours and the bounding box of each colour region (to redraw a design as vector).
// Usage: node sample-image.js <image>
'use strict';
const path = require('path');
const { launch, sleep } = require('./pipe-chrome');
const img = path.resolve(process.argv[2]).replace(/\\/g, '/');

(async () => {
  const b = await launch(null, { profile: 'aux' });
  try {
    const page = await b.newPage('about:blank');
    await page.send('Page.navigate', { url: 'file:///' + img });
    await sleep(1200);
    const r = await page.evaluate(`(async () => {
      const im = document.querySelector('img');
      await im.decode();
      const W = im.naturalWidth, H = im.naturalHeight;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d'); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, W, H).data;
      const px = (x, y) => { const i = (y * W + x) * 4; return [d[i], d[i + 1], d[i + 2]]; };
      const hex = (p) => '#' + p.map(v => v.toString(16).padStart(2, '0')).join('');
      // classify by nearest reference colour
      const refs = { bg: [238, 234, 232], navy: [34, 44, 57], yellow: [249, 200, 122], teal: [75, 178, 182], coral: [251, 143, 123], lavender: [211, 207, 249] };
      const dist = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
      const box = {}, sum = {};
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const p = px(x, y); let best = null, bd = 1e9;
        for (const [k, v] of Object.entries(refs)) { const dd = dist(p, v); if (dd < bd) { bd = dd; best = k; } }
        if (bd > 900) continue;   // edge / shadow pixels
        const b = box[best] || (box[best] = { x0: W, y0: H, x1: 0, y1: 0, n: 0 });
        b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); b.n++;
        const s = sum[best] || (sum[best] = [0, 0, 0, 0]); s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++;
      }
      const avg = {}; for (const [k, s] of Object.entries(sum)) avg[k] = hex(s.slice(0, 3).map(v => Math.round(v / s[3])));
      // a few horizontal and vertical scans through the middle of the shapes
      const scanRow = (y) => { const out = []; let prev = ''; for (let x = 0; x < W; x++) { const p = px(x, y); let best = null, bd = 1e9; for (const [k, v] of Object.entries(refs)) { const dd = dist(p, v); if (dd < bd) { bd = dd; best = k; } } const k = bd > 900 ? '?' : best; if (k !== prev) { out.push(x + ':' + k); prev = k; } } return out.join(' '); };
      const scanCol = (x) => { const out = []; let prev = ''; for (let y = 0; y < H; y++) { const p = px(x, y); let best = null, bd = 1e9; for (const [k, v] of Object.entries(refs)) { const dd = dist(p, v); if (dd < bd) { bd = dd; best = k; } } const k = bd > 900 ? '?' : best; if (k !== prev) { out.push(y + ':' + k); prev = k; } } return out.join(' '); };
      return { W, H, avg, box, rows: { y_mid_top: scanRow(Math.round(H * 0.43)), y_mid_bot: scanRow(Math.round(H * 0.585)) }, cols: { x_left: scanCol(Math.round(W * 0.33)), x_right: scanCol(Math.round(W * 0.66)), x_far_right: scanCol(Math.round(W * 0.735)) } };
    })()`);
    console.log(JSON.stringify(r, null, 1));
  } finally {
    await b.close();
  }
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
