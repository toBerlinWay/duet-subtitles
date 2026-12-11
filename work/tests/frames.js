// Capture the player (with Duet's subtitles) at several moments, at 2x resolution, for store screenshots.
// Usage: node frames.js <videoId> <ui lang> <translation lang> <output folder> <time[:action]> [...]
//   action: none (just subtitles) | trans (translate panel open) | style (style panel open) | flash (A/S/D hint)
// Translations are answered from work/fixtures/<videoId>.<lang>.<tlang>.json. YouTube's controls are hidden.
'use strict';
const fs = require('fs');
const path = require('path');
const { launch, sleep } = require('./pipe-chrome');

const [videoId, uiLang, tlang, outDir, ...shots] = process.argv.slice(2);
const ext = path.join(__dirname, '..', '..', 'extension');
const dir = path.join(__dirname, '..', 'fixtures');
const fxFile = fs.readdirSync(dir).find((f) => f.startsWith(videoId + '.') && f.endsWith('.' + tlang + '.json'));
const fx = fxFile ? JSON.parse(fs.readFileSync(path.join(dir, fxFile), 'utf8')) : null;

(async () => {
  const b = await launch(ext, { lang: uiLang, profile: 'shots' });
  try {
    const page = await b.newPage('about:blank');
    await page.send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: 2, mobile: false });
    page.on((m) => {
      if (m.method !== 'Fetch.requestPaused') return;
      if (fx && fx.trans && m.params.request.url.includes('tlang=')) {
        page.send('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'application/json; charset=UTF-8' }], body: Buffer.from(JSON.stringify(fx.trans)).toString('base64') }).catch(() => {});
      } else page.send('Fetch.continueRequest', { requestId: m.params.requestId }).catch(() => {});
    });
    await page.send('Fetch.enable', { patterns: [{ urlPattern: '*api/timedtext*', requestStage: 'Request' }] });
    await page.send('Page.navigate', { url: 'https://www.youtube.com/' });
    await sleep(3000);
    await page.evaluate(`(() => { document.dispatchEvent(new CustomEvent('dualsubs:save', { detail: JSON.stringify({ target: '${tlang}', mode: 'both', smart: true, pos: { x: 50, y: 7 }, orig: { size: ${Number(process.env.SUB_SIZE || 20)} }, trans: { size: ${Number(process.env.SUB_SIZE || 20)} }, rev: Date.now() }) })); return true; })()`);
    await sleep(600);
    await page.send('Page.navigate', { url: 'https://www.youtube.com/watch?v=' + videoId });
    await sleep(5000);
    await page.evaluate(`(async () => {
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      let p = null, pr = null;
      for (let i = 0; i < 60; i++) { p = document.querySelector('#movie_player'); pr = p && p.getPlayerResponse && p.getPlayerResponse(); if (pr && pr.videoDetails && !p.classList.contains('ad-showing')) break; await sleep(500); }
      p.mute(); p.playVideo(); await sleep(1500);
      if (!p.isSubtitlesOn()) p.toggleSubtitlesOn();
      p.setPlaybackQualityRange && p.setPlaybackQualityRange('hd1080', 'hd1080');
      for (let i = 0; i < 40; i++) { await sleep(250); if (window.__dualSubs.page.state.cues && (window.__dualSubs.page.state.trans || ${!fx || !fx.trans})) break; }
      const s = document.createElement('style');
      s.textContent = '.ytp-chrome-bottom,.ytp-chrome-top,.ytp-gradient-bottom,.ytp-gradient-top,.ytp-pause-overlay,.ytp-ce-element,.ytp-paid-content-overlay,.ytp-spinner,.ytp-bezel,.ytp-cards-teaser,.iv-branding,.ytp-watermark{display:none!important}';
      document.head.append(s);
      return true;
    })()`, 90000);
    const clipOf = () => page.evaluate(`(() => { window.scrollTo(0, 0); const r = document.querySelector('#movie_player').getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; })()`);
    const q = (sel) => page.evaluate(`(() => { const el = document.getElementById('dual-subs-host').shadowRoot.querySelector(${JSON.stringify(sel)}); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    const click = async (sel) => { const pt = await q(sel); if (!pt) return false; for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x: pt.x, y: pt.y, button: 'left', clickCount: 1 }); await sleep(500); return true; };
    fs.mkdirSync(outDir, { recursive: true });
    for (const shot of shots) {
      const [tStr, action = 'none'] = shot.split(':');
      const t = Number(tStr);
      await page.evaluate(`(async () => {
        const sleep = ms => new Promise(r => setTimeout(r, ms));
        const p = document.querySelector('#movie_player'); p.seekTo(${t}, true); p.playVideo();
        const v = p.querySelector('video');
        for (let i = 0; i < 60; i++) { await sleep(250); if (p.getPlayerState() === 1 && v.readyState >= 3 && v.currentTime > ${t + 0.5}) break; }
        // make sure a picture has actually been drawn (the first shot after loading could come out black)
        for (let k = 0; k < 3; k++) await Promise.race([sleep(400), new Promise((r) => (v.requestVideoFrameCallback ? v.requestVideoFrameCallback(() => r()) : setTimeout(r, 200)))]);   // never wait forever
        await sleep(300); p.pauseVideo(); await sleep(900);
        p.classList.add('ytp-autohide');
        window.__dualSubs.page.redraw(true);
        return true;
      })()`, 60000);
      if (action !== 'none') {
        await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: (await q('.txt')).x, y: (await q('.txt')).y });
        await sleep(400);
        if (action === 'flash') {
          await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 5 });
          await page.evaluate(`(() => { const p = document.querySelector('#movie_player'); return true; })()`);
          await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 's', code: 'KeyS', windowsVirtualKeyCode: 83, nativeVirtualKeyCode: 83 });
          await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 's', code: 'KeyS', windowsVirtualKeyCode: 83, nativeVirtualKeyCode: 83 });
          await sleep(350);
          await page.evaluate(`(async () => { const p = document.querySelector('#movie_player'); p.pauseVideo(); p.classList.add('ytp-autohide'); return true; })()`);
        } else {
                await click(`.nav button[data-panel="${action}"]`);
          if (action === 'trans') await page.evaluate(`(() => { const r = document.getElementById('dual-subs-host').shadowRoot; const c = r.querySelector('.lang.cur'); if (c) c.scrollIntoView({ block: 'center' }); return true; })()`);
          await page.evaluate(`(() => { const p = document.querySelector('#movie_player'); p.classList.add('ytp-autohide'); window.__dualSubs.page.redraw(true); return true; })()`);
          await sleep(300);
        }
      }
      const clip = await clipOf();
      const r = await page.send('Page.captureScreenshot', { format: 'png', clip: Object.assign({ scale: 1 }, clip) });
      const name = `t${String(t).replace('.', '_')}-${action}.png`;
      fs.writeFileSync(path.join(outDir, name), Buffer.from(r.data, 'base64'));
      // where the interesting part is (CSS px inside the player), so the composer can crop to it
      const geo = await page.evaluate(`(() => {
        const p = document.querySelector('#movie_player'), pr = p.getBoundingClientRect();
        const root = document.getElementById('dual-subs-host').shadowRoot;
        const rel = (el) => { if (!el || el.hidden || getComputedStyle(el).display === 'none') return null; const r = el.getBoundingClientRect(); if (!r.width) return null; return { x: r.left - pr.left, y: r.top - pr.top, w: r.width, h: r.height }; };
        const v = p.querySelector('video');
        const ar = v && v.videoWidth ? v.videoWidth / v.videoHeight : 16 / 9;
        const contentH = Math.min(pr.height, pr.width / ar);
        return { W: pr.width, H: pr.height, letterbox: Math.max(0, (pr.height - contentH) / 2), box: rel(root.querySelector('.box')), bar: rel(root.querySelector('.bar')), panel: rel(root.querySelector('.panel')), flash: root.querySelector('.flash.show') ? rel(root.querySelector('.flash')) : null };
      })()`);
      fs.writeFileSync(path.join(outDir, name.replace('.png', '.json')), JSON.stringify(geo));
      console.log('saved', name);
      if (action !== 'none') {
        await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 5 });
        await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: clip.x + 40, y: clip.y + 40, button: 'left', clickCount: 1 });
        await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: clip.x + 40, y: clip.y + 40, button: 'left', clickCount: 1 });
        await sleep(300);
      }
    }
  } finally {
    await b.close();
  }
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
