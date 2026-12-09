// Put images side by side on one page and render it to PNG (to review many images at once).
// Usage: node contact-sheet.js <output.png> <columns> <cell px> <image> [image ...]
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const [out, colsArg, cellArg, ...imgs] = process.argv.slice(2);
const cols = Number(colsArg);
const cell = Number(cellArg);
const rows = Math.ceil(imgs.length / cols);
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#888;display:grid;grid-template-columns:repeat(${cols},${cell}px);gap:6px;padding:6px;font:14px Arial}
figure{margin:0;position:relative}img{width:${cell}px;height:${cell}px;object-fit:contain;display:block;background:#ccc}
figcaption{position:absolute;left:4px;top:4px;background:#000c;color:#fff;padding:1px 6px;border-radius:4px}</style>
${imgs.map((p, i) => `<figure><img src="file:///${path.resolve(p).replace(/\\/g, '/')}"><figcaption>${i + 1}</figcaption></figure>`).join('')}`;
const tmp = path.join(path.dirname(path.resolve(out)), '_sheet.html');
fs.writeFileSync(tmp, html);
execFileSync('node', [path.join(__dirname, 'render.js'), tmp, out, String(cols * (cell + 6) + 6), String(rows * (cell + 6) + 6), '1'], { stdio: 'inherit' });
fs.unlinkSync(tmp);
