// Build the Chrome Web Store screenshots (1280x800) for every locale in store/screenshots.json.
// Usage: node make-shots.js [--no-capture] [locale ...]      (default: all)
//   1. frames.js captures the player with Duet in that locale's UI language and translation
//      (--no-capture reuses the frames already in work/shots/<locale>)
//   2. each frame is placed on a branded background with the locale's headline
//   3. the same crop without background and headline is saved for the project page
// Output: store/images/screenshots/<locale>/1.png ... 5.png
//         docs/assets/shots/<locale>/1.webp ... 5.webp
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..', '..');
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'store', 'screenshots.json'), 'utf8'));
const capture = !process.argv.includes('--no-capture');
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const tests = __dirname;
const url = (p) => 'file:///' + path.resolve(p).replace(/\\/g, '/');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

require(path.join(root, 'extension', 'src', 'split.js'));
const split = globalThis.__dualSubs.split;

const srtTime = (sec) => {
  const ms = Math.round(sec * 1000);
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return p(Math.floor(ms / 3600000)) + ':' + p(Math.floor(ms / 60000) % 60) + ':' + p(Math.floor(ms / 1000) % 60) + ',' + p(ms % 1000, 3);
};
// a few .srt blocks around a time, built the same way the extension builds them
const srtSample = (fx, at, count) => {
  const r = split.build(fx.orig, fx.origLang, fx.trans, fx.transLang) || { o: split.basic(fx.orig, fx.origLang), t: null };
  let i = r.o.findIndex((c) => c.end > at);
  if (i < 0) i = 0;
  const out = [];
  for (let k = i; k < Math.min(r.o.length, i + count); k++) {
    out.push({ n: k + 1, time: srtTime(r.o[k].start) + ' --> ' + srtTime(r.o[k].end), o: r.o[k].content, t: r.t && r.t[k] ? r.t[k].content : '' });
  }
  return out;
};

// Which part of the player to show (CSS px inside the player). Always drops the black bar above the picture;
// for panel and key-hint shots, zooms in on the menu/hint and the subtitles so the small UI is readable.
const cropFor = (geo, action) => {
  const W = geo.W;
  const H = geo.H;
  // the black bar can be part of the video itself (a letterboxed film), so a fixed share can be set in the config
  const top = Math.round(Math.max(geo.letterbox, (cfg.letterboxTop || 0) * H));
  let crop = { x: 0, y: top, w: W, h: H - top };
  const parts = [geo.box, geo.bar, action === 'trans' || action === 'style' ? geo.panel : null, action === 'flash' ? geo.flash : null].filter(Boolean);
  if (action !== 'none' && parts.length) {
    const m = 34;
    let x0 = Math.min(...parts.map((r) => r.x)) - m;
    let y0 = Math.min(...parts.map((r) => r.y)) - m;
    let x1 = Math.max(...parts.map((r) => r.x + r.w)) + m;
    let y1 = Math.max(...parts.map((r) => r.y + r.h)) + m;
    const aspect = 1080 / 600;
    let w = Math.max(x1 - x0, W * 0.6);
    let h = Math.max(y1 - y0, w / aspect);
    w = Math.max(w, h * aspect);
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    w = Math.min(w, W);
    h = Math.min(h, H);
    crop = { x: Math.max(0, Math.min(W - w, cx - w / 2)), y: Math.max(0, Math.min(H - h, cy - h / 2)), w, h };
  }
  return crop;
};

const page = (caption, frame, geo, crop, srt, title) => {
  // with an .srt file: video on the left, file on the right; otherwise the video is centred
  const maxW = srt ? 740 : 1080;
  const scale = Math.min(maxW / crop.w, 600 / crop.h);
  const sw = Math.round(crop.w * scale);
  const sh = Math.round(crop.h * scale);
  const left = srt ? 40 : Math.round((1280 - sw) / 2);
  const top = 168 + Math.round((608 - sh) / 2);
  return `<!doctype html><meta charset="utf-8">
<style>
html,body{margin:0;width:1280px;height:800px;overflow:hidden}
body{background:#121a22;position:relative;color:#fff;font-family:"Segoe UI","Microsoft YaHei","Microsoft JhengHei","Yu Gothic UI","Malgun Gothic",Roboto,Arial,sans-serif}
.glow{position:absolute;border-radius:50%;filter:blur(90px)}
.g1{width:560px;height:380px;left:-140px;top:-190px;background:#f9c87b;opacity:.5}
.g2{width:600px;height:400px;right:-170px;top:-150px;background:#4cb3b8;opacity:.5}
.g3{width:560px;height:320px;left:180px;bottom:-260px;background:#fa8e7a;opacity:.3}
.g4{width:460px;height:320px;right:60px;bottom:-250px;background:#d2cff9;opacity:.28}
.brand{position:absolute;top:28px;left:0;right:0;display:flex;justify-content:center;align-items:center;gap:10px;font-size:19px;font-weight:600;color:#e7ecf1;letter-spacing:.02em}
.brand img{width:30px;height:30px}
h1{position:absolute;top:70px;left:50px;right:50px;margin:0;text-align:center;font-size:46px;line-height:1.1;font-weight:700;white-space:nowrap;text-shadow:0 2px 18px rgba(0,0,0,.35)}
.shot{position:absolute;left:${left}px;top:${top}px;width:${sw}px;height:${sh}px;border-radius:14px;overflow:hidden;background:#000;box-shadow:0 18px 60px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.09)}
.shot img{position:absolute;left:${Math.round(-crop.x * scale)}px;top:${Math.round(-crop.y * scale)}px;width:${Math.round(geo.W * scale)}px;height:${Math.round(geo.H * scale)}px;display:block}
.srt{position:absolute;right:40px;top:${top + Math.round(sh / 2)}px;transform:translateY(-50%);width:${1280 - 40 - sw - 40 - 24}px;border-radius:12px;background:rgba(14,19,25,.97);box-shadow:0 20px 60px rgba(0,0,0,.65),0 0 0 1px rgba(255,255,255,.12);overflow:hidden}
.srt .bar{display:flex;align-items:center;gap:8px;padding:10px 14px;background:rgba(255,255,255,.06);font-size:13px;color:#cfd6dd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.srt .bar i{flex:none;width:10px;height:10px;border-radius:50%;background:#fa8e7a;box-shadow:16px 0 #f9c87b,32px 0 #4cb3b8;margin-right:40px}
.srt pre{margin:0;padding:12px 16px 14px;font:15px/1.5 Consolas,"Cascadia Mono","Microsoft YaHei","Yu Gothic UI","Malgun Gothic",monospace;color:#e5e7eb;white-space:pre-wrap}
.srt .n{color:#f9c87b}.srt .tm{color:#8aa0b0}.srt .t{color:#7fd6d3}
</style>
<div class="glow g1"></div><div class="glow g2"></div><div class="glow g3"></div><div class="glow g4"></div>
<div class="brand"><img src="${url(path.join(root, 'extension', 'icons', '128.png'))}">Duet</div>
<h1 id="h">${esc(caption)}</h1>
<div class="shot"><img src="${url(frame)}"></div>
${srt ? `<div class="srt"><div class="bar"><i></i>${esc(title)}</div><pre>${srt.map((b) => `<span class="n">${b.n}</span>\n<span class="tm">${b.time}</span>\n${esc(b.o)}\n<span class="t">${esc(b.t)}</span>`).join('\n\n')}</pre></div>` : ''}
<script>
// keep the headline on one line
const h = document.getElementById('h');
let size = 46;
while (h.scrollWidth > h.clientWidth && size > 28) { size -= 1; h.style.fontSize = size + 'px'; }
</script>`;
};

// The same picture for the project page: only the video (and the .srt card), no background or headline.
const BARE_W = 1080;
const bare = (frame, geo, crop, srt, title) => {
  // with an .srt file: video on the left, the file on the right, both centred in a 1080x420 picture
  const maxW = srt ? 600 : BARE_W;
  const scale = Math.min(maxW / crop.w, (srt ? 420 : 640) / crop.h);
  const sw = Math.round(crop.w * scale);
  const sh = Math.round(crop.h * scale);
  const W = srt ? BARE_W : sw;
  const H = srt ? 420 : sh;
  return { w: W, h: H, html: `<!doctype html><meta charset="utf-8">
<style>
html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:transparent;font-family:"Segoe UI","Microsoft YaHei","Yu Gothic UI","Malgun Gothic",Roboto,Arial,sans-serif}
.shot{position:absolute;left:0;top:${Math.round((H - sh) / 2)}px;width:${sw}px;height:${sh}px;border-radius:12px;overflow:hidden;background:#000}
.shot img{position:absolute;left:${Math.round(-crop.x * scale)}px;top:${Math.round(-crop.y * scale)}px;width:${Math.round(geo.W * scale)}px;height:${Math.round(geo.H * scale)}px;display:block}
.srt{position:absolute;right:0;top:50%;transform:translateY(-50%);width:${W - sw - 24}px;max-height:${H}px;border-radius:12px;background:#0e1319;box-shadow:0 0 0 1px rgba(255,255,255,.12) inset;overflow:hidden}
.srt .bar{display:flex;align-items:center;gap:8px;padding:10px 14px;background:rgba(255,255,255,.06);font-size:13px;color:#cfd6dd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.srt .bar i{flex:none;width:10px;height:10px;border-radius:50%;background:#fa8e7a;box-shadow:16px 0 #f9c87b,32px 0 #4cb3b8;margin-right:40px}
.srt pre{margin:0;padding:12px 16px 14px;font:15px/1.5 Consolas,"Cascadia Mono","Microsoft YaHei","Yu Gothic UI","Malgun Gothic",monospace;color:#e5e7eb;white-space:pre-wrap}
.srt .n{color:#f9c87b}.srt .tm{color:#8aa0b0}.srt .t{color:#7fd6d3}
</style>
<div class="shot"><img src="${url(frame)}"></div>
${srt ? `<div class="srt"><div class="bar"><i></i>${esc(title)}</div><pre>${srt.map((b) => `<span class="n">${b.n}</span>\n<span class="tm">${b.time}</span>\n${esc(b.o)}\n<span class="t">${esc(b.t)}</span>`).join('\n\n')}</pre></div>` : ''}` };
};

for (const [loc, L] of Object.entries(cfg.locales)) {
  if (only.length && !only.includes(loc)) continue;
  const raw = path.join(root, 'work', 'shots', loc);
  fs.mkdirSync(raw, { recursive: true });
  const args = [path.join(tests, 'frames.js'), cfg.video, L.ui, L.tlang, raw, ...cfg.shots.map((s) => s.time + ':' + s.action)];
  if (capture) {
    console.log(`[${loc}] capturing ${cfg.shots.length} frames (${L.ui}, ${L.tlang})`);
    execFileSync('node', args, { stdio: ['ignore', 'ignore', 'inherit'], env: Object.assign({}, process.env, { SUB_SIZE: String(cfg.subtitleSize) }) });
  }
  const fxFile = fs.readdirSync(path.join(root, 'work', 'fixtures')).find((f) => f.startsWith(cfg.video + '.') && f.endsWith('.' + L.tlang + '.json'));
  const fx = JSON.parse(fs.readFileSync(path.join(root, 'work', 'fixtures', fxFile), 'utf8'));
  const outDir = path.join(root, 'store', 'images', 'screenshots', loc);
  const webDir = path.join(root, 'docs', 'assets', 'shots', loc);
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(webDir, { recursive: true });
  cfg.shots.forEach((s, i) => {
    const frame = path.join(raw, `t${String(s.time).replace('.', '_')}-${s.action}.png`);
    const geo = JSON.parse(fs.readFileSync(frame.replace('.png', '.json'), 'utf8'));
    const srt = s.srt ? srtSample(fx, s.srtFrom || s.time, 3) : null;
    const title = (fx.title || 'subtitles').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() + '.' + fx.origLang + '-' + fx.transLang + '.srt';
    const crop = cropFor(geo, s.action);
    const html = path.join(raw, `compose-${i + 1}.html`);
    fs.writeFileSync(html, page(L.captions[i], frame, geo, crop, srt, title));
    execFileSync('node', [path.join(tests, 'render.js'), html, path.join(outDir, `${i + 1}.png`), '1280', '800', '1'], { stdio: ['ignore', 'ignore', 'inherit'] });
    const b = bare(frame, geo, crop, srt, title);
    const bareHtml = path.join(raw, `bare-${i + 1}.html`);
    fs.writeFileSync(bareHtml, b.html);
    execFileSync('node', [path.join(tests, 'render.js'), bareHtml, path.join(webDir, `${i + 1}.webp`), String(b.w), String(b.h), '1'], { stdio: ['ignore', 'ignore', 'inherit'] });
  });
  console.log(`[${loc}] done -> store/images/screenshots/${loc}, docs/assets/shots/${loc}`);
}
