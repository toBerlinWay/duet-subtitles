// Turn the chosen Midjourney images into the project page's art (docs/assets/art/):
//   birds.webp, lyre.webp: black ink engravings on white, cropped to the ink with a margin
//                          (the page multiplies them onto the paper, so the white disappears)
//   paper.webp:            a 512 px seamless paper tile: the page's paper colour plus a faint copy of the texture's grain
// Usage: node make-art.js
'use strict';
const fs = require('fs');
const path = require('path');
const { launch } = require('./pipe-chrome');

const root = path.join(__dirname, '..', '..');
const mj = path.join(root, 'store', 'images', 'mj');
const out = path.join(root, 'docs', 'assets', 'art');
const PAPER = [241, 240, 247];   // #f1f0f7, same as --paper in docs/index.html
const JOBS = [
  { name: 'birds.webp', src: '6c3f9ad0-2454-486c-84ae-4327fd908bef_0_0.png', kind: 'ink', width: 960 },
  { name: 'lyre.webp', src: 'f02732a0-986c-4155-bbcc-9ec284fc3b4c_0_2.png', kind: 'ink', width: 720 },
  { name: 'paper.webp', src: 'a52245ae-27fc-4b21-a594-3aa37910ea0f_0_0.png', kind: 'paper', width: 512 },
];

const dataUrl = (file) => 'data:image/png;base64,' + fs.readFileSync(file).toString('base64');

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await launch(null, { profile: process.env.RENDER_PROFILE || 'aux' });
  try {
    const page = await b.newPage('about:blank');
    for (const job of JOBS) {
      const result = await page.evaluate(`(async () => {
        const img = new Image();
        img.src = ${JSON.stringify(dataUrl(path.join(mj, job.src)))};
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        const x = c.getContext('2d');
        x.drawImage(img, 0, 0);
        const d = x.getImageData(0, 0, c.width, c.height).data;
        const kind = ${JSON.stringify(job.kind)};
        const W = ${job.width};
        if (kind === 'ink') {
          // bounding box of the ink (anything clearly darker than the white ground)
          let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
          for (let y = 0; y < c.height; y++) for (let i = 0; i < c.width; i++) {
            const p = (y * c.width + i) * 4;
            if (d[p] + d[p + 1] + d[p + 2] < 600) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (y < y0) y0 = y; if (y > y1) y1 = y; }
          }
          const m = Math.round((x1 - x0) * 0.04);
          x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(c.width - 1, x1 + m); y1 = Math.min(c.height - 1, y1 + m);
          const w = x1 - x0 + 1, h = y1 - y0 + 1;
          const o = document.createElement('canvas');
          o.width = Math.min(W, w); o.height = Math.round(h * o.width / w);
          const ox = o.getContext('2d');
          ox.fillStyle = '#fff'; ox.fillRect(0, 0, o.width, o.height);
          ox.imageSmoothingQuality = 'high';
          ox.drawImage(c, x0, y0, w, h, 0, 0, o.width, o.height);
          // lift near-white to pure white so nothing tints the paper under multiply
          const od = ox.getImageData(0, 0, o.width, o.height);
          for (let p = 0; p < od.data.length; p += 4) {
            const l = (od.data[p] + od.data[p + 1] + od.data[p + 2]) / 3;
            const v = l > 236 ? 255 : Math.round(l * 255 / 236);
            od.data[p] = od.data[p + 1] = od.data[p + 2] = Math.min(255, v);
          }
          ox.putImageData(od, 0, 0);
          return { url: o.toDataURL('image/webp', 0.86), w: o.width, h: o.height, crop: [x0, y0, w, h] };
        }
        // paper: scale the seamless tile down, then keep only its grain around the page colour
        const o = document.createElement('canvas');
        o.width = o.height = W;
        const ox = o.getContext('2d');
        ox.imageSmoothingQuality = 'high';
        ox.drawImage(img, 0, 0, W, W);
        const od = ox.getImageData(0, 0, W, W);
        let sum = 0;
        for (let p = 0; p < od.data.length; p += 4) sum += (od.data[p] + od.data[p + 1] + od.data[p + 2]) / 3;
        const mean = sum / (W * W);
        const K = 0.32;
        const P = ${JSON.stringify(PAPER)};
        for (let p = 0; p < od.data.length; p += 4) {
          const dl = ((od.data[p] + od.data[p + 1] + od.data[p + 2]) / 3 - mean) * K;
          od.data[p] = P[0] + dl; od.data[p + 1] = P[1] + dl; od.data[p + 2] = P[2] + dl;
        }
        ox.putImageData(od, 0, 0);
        return { url: o.toDataURL('image/webp', 0.9), w: W, h: W, mean };
      })()`, 120000);
      const buf = Buffer.from(result.url.split(',')[1], 'base64');
      fs.writeFileSync(path.join(out, job.name), buf);
      console.log('saved', job.name, result.w + 'x' + result.h, Math.round(buf.length / 1024) + ' KB', result.crop ? 'crop ' + result.crop.join(',') : '');
    }
  } finally {
    await b.close();
  }
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
