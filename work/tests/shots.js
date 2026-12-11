// Screenshot every part of the UI in the test Chrome, to check how it looks.
// Usage: node shots.js <output folder> [videoId] [seconds] [ui language, e.g. zh-TW] [translation language]
// Set SHOT_SCALE=2 for double-resolution shots.
// Saves: ui-subs.png, ui-nav.png, ui-trans.png, ui-style.png, ui-help.png, ui-flash.png (player area only).
'use strict';
const fs = require('fs');
const path = require('path');
const { launch, sleep } = require('./pipe-chrome');

const [outDir = path.join(__dirname, '..', 'logs'), videoId = 'U30xZxf_9aw', at = '19.5', lang = 'en-US', target = 'zh-Hant'] = process.argv.slice(2);
const ext = path.join(__dirname, '..', '..', 'extension');
const fixtureDir = path.join(__dirname, '..', 'fixtures');
const fxFile = fs.readdirSync(fixtureDir).find((f) => f.startsWith(videoId + '.'));
const fx = fxFile ? JSON.parse(fs.readFileSync(path.join(fixtureDir, fxFile), 'utf8')) : null;

(async () => {
  const b = await launch(ext, { lang });
  const killer = setTimeout(async () => { console.log('timeout'); try { await b.close(); } catch (e) { /* ignore */ } process.exit(3); }, 200000);
  try {
    const page = await b.newPage('about:blank');
    await page.send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: Number(process.env.SHOT_SCALE) || 1, mobile: false });   // SHOT_SCALE=2 for sharp close-ups
    page.on((m) => {
      if (m.method !== 'Fetch.requestPaused') return;
      if (fx && fx.trans && m.params.request.url.includes('tlang=')) {
        page.send('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'application/json; charset=UTF-8' }], body: Buffer.from(JSON.stringify(fx.trans)).toString('base64') }).catch(() => {});
      } else page.send('Fetch.continueRequest', { requestId: m.params.requestId }).catch(() => {});
    });
    await page.send('Fetch.enable', { patterns: [{ urlPattern: '*api/timedtext*', requestStage: 'Request' }] });
    await page.send('Page.navigate', { url: 'https://www.youtube.com/' });
    await sleep(3500);
    await page.evaluate(`document.dispatchEvent(new CustomEvent('dualsubs:save', { detail: JSON.stringify({ target: '${target}', mode: 'both', rev: Date.now() }) }))`);
    await sleep(500);
    await page.send('Page.navigate', { url: 'https://www.youtube.com/watch?v=' + videoId });
    await sleep(5000);
    const clip = await page.evaluate(`(async () => {
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      let p = null, pr = null;
      for (let i = 0; i < 60; i++) { p = document.querySelector('#movie_player'); pr = p && p.getPlayerResponse && p.getPlayerResponse(); if (pr && pr.videoDetails && !p.classList.contains('ad-showing')) break; await sleep(500); }
      p.mute(); p.playVideo(); await sleep(1500);
      if (!p.isSubtitlesOn()) p.toggleSubtitlesOn();
      const list = p.getOption('captions', 'tracklist', { includeAsr: true }) || [];
      const asr = list.find(t => t.kind === 'asr');
      const cur = p.getOption('captions', 'track');
      if (asr && (!cur || cur.kind !== 'asr')) p.setOption('captions', 'track', asr);
      await sleep(5000);
      p.seekTo(${Number(at)}, true);
      for (let i = 0; i < 40; i++) { await sleep(250); if (p.getPlayerState() === 1 && p.getCurrentTime() > ${Number(at) + 0.3}) break; }
      await sleep(1200);
      p.pauseVideo();
      window.scrollTo(0, 0);
      const r = p.getBoundingClientRect();
      return { x: r.left, y: r.top, width: r.width, height: r.height };
    })()`, 120000);
    const q = (sel) => page.evaluate(`(() => { const root = document.getElementById('dual-subs-host').shadowRoot; const el = root.querySelector(${JSON.stringify(sel)}); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    const move = async (pt) => { await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pt.x, y: pt.y }); await sleep(450); };
    const click = async (sel) => {
      const pt = await q(sel);
      if (!pt) { console.log('  (missing ' + sel + ')'); return false; }
      await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pt.x, y: pt.y });
      await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: pt.x, y: pt.y, button: 'left', clickCount: 1 });
      await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: pt.x, y: pt.y, button: 'left', clickCount: 1 });
      await sleep(500);
      return true;
    };
    const shot = async (name) => {
      const r = await page.send('Page.captureScreenshot', { format: 'png', clip: Object.assign({ scale: 1 }, clip) });
      fs.writeFileSync(path.join(outDir, name), Buffer.from(r.data, 'base64'));
      console.log('saved', name);
    };
    await shot('ui-subs.png');
    await move(await q('.txt'));
    await shot('ui-nav.png');
    await click('.nav button[data-panel="trans"]');
    await move({ x: clip.x + 30, y: clip.y + 30 });
    await shot('ui-trans.png');
    await click('.nav button[data-panel="style"]');
    await move({ x: clip.x + 30, y: clip.y + 30 });
    await shot('ui-style.png');
    await click('.nav button[data-panel="help"]');
    await move({ x: clip.x + 30, y: clip.y + 30 });
    await shot('ui-help.png');
    await click('.panel .head .x');
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 's', code: 'KeyS', windowsVirtualKeyCode: 83, nativeVirtualKeyCode: 83 });
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 's', code: 'KeyS', windowsVirtualKeyCode: 83, nativeVirtualKeyCode: 83 });
    await sleep(350);
    await page.evaluate(`document.querySelector('#movie_player').pauseVideo()`);
    await shot('ui-flash.png');
  } finally {
    clearTimeout(killer);
    await b.close();
  }
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
