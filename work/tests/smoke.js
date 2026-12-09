// Quick look: load the extension in the test Chrome, open a video with CC on, print what the extension sees.
// Usage: node smoke.js [videoId] [translation language]
'use strict';
const fs = require('fs');
const path = require('path');
const { launch, sleep } = require('./pipe-chrome');

const ext = path.join(__dirname, '..', '..', 'extension');
const videoId = process.argv[2] || 'U30xZxf_9aw';
const target = process.argv[3] || 'zh-Hant';
const fixtureDir = path.join(__dirname, '..', 'fixtures');
const fxFile = fs.readdirSync(fixtureDir).find((f) => f.startsWith(videoId + '.'));
const fx = fxFile ? JSON.parse(fs.readFileSync(path.join(fixtureDir, fxFile), 'utf8')) : null;

(async () => {
  const b = await launch(ext);
  const killer = setTimeout(async () => { console.log('timeout'); try { await b.close(); } catch (e) { /* ignore */ } process.exit(3); }, 150000);
  try {
    console.log('browser', b.version, 'extension', b.extensionId);
    const page = await b.newPage('about:blank');
    const errors = [];
    page.on((m) => {
      if (m.method === 'Runtime.exceptionThrown') errors.push((m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description || m.params.exceptionDetails.text || '').slice(0, 300));
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('console: ' + m.params.args.map((a) => a.value || a.description || '').join(' ').slice(0, 300));
      if (m.method !== 'Fetch.requestPaused') return;
      if (fx && fx.trans && m.params.request.url.includes('tlang=')) {
        page.send('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'application/json; charset=UTF-8' }], body: Buffer.from(JSON.stringify(fx.trans)).toString('base64') }).catch(() => {});
      } else page.send('Fetch.continueRequest', { requestId: m.params.requestId }).catch(() => {});
    });
    await page.send('Fetch.enable', { patterns: [{ urlPattern: '*api/timedtext*', requestStage: 'Request' }] });
    await page.send('Page.navigate', { url: 'https://www.youtube.com/' });
    await sleep(4000);
    console.log('ns on home page:', await page.evaluate(`JSON.stringify(Object.keys(window.__dualSubs || {}))`));
    await page.evaluate(`document.dispatchEvent(new CustomEvent('dualsubs:save', { detail: JSON.stringify({ target: '${target}', mode: 'both', rev: Date.now() }) }))`);
    await sleep(500);
    await page.send('Page.navigate', { url: 'https://www.youtube.com/watch?v=' + videoId });
    await sleep(5000);
    const r = await page.evaluate(`(async () => {
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      let p = null, pr = null;
      for (let i = 0; i < 60; i++) { p = document.querySelector('#movie_player'); pr = p && p.getPlayerResponse && p.getPlayerResponse(); if (pr && pr.videoDetails && !p.classList.contains('ad-showing')) break; await sleep(500); }
      p.mute(); p.playVideo(); await sleep(1500);
      if (!p.isSubtitlesOn()) p.toggleSubtitlesOn();
      const list = p.getOption('captions', 'tracklist', { includeAsr: true }) || [];
      const asr = list.find(t => t.kind === 'asr');
      const cur = p.getOption('captions', 'track');
      if (asr && (!cur || cur.kind !== 'asr')) p.setOption('captions', 'track', asr);
      await sleep(6000);
      p.seekTo(20, true);
      await sleep(2500);
      const NS = window.__dualSubs, st = NS.page.state;
      const host = document.getElementById('dual-subs-host');
      const root = host && host.shadowRoot;
      const txt = root ? [...root.querySelectorAll('.txt')].map(e => ({ text: e.textContent, shown: !e.parentElement.hidden, font: getComputedStyle(e).font.slice(0, 60), bg: getComputedStyle(e).backgroundColor })) : null;
      const box = root && root.querySelector('.box');
      const br = box && box.getBoundingClientRect(), pr2 = p.getBoundingClientRect();
      p.pauseVideo();
      return {
        track: st.track && { lang: st.track.lang, kind: st.track.kind, vid: st.track.vid, events: st.track.json.events.length },
        trans: st.trans && { lang: st.trans.lang, events: st.trans.json.events.length }, transError: st.transError,
        cues: st.cues && { o: st.cues.o.length, t: st.cues.t && st.cues.t.length, aligned: st.cues.aligned }, split: NS.split.state.last,
        playerOn: p.classList.contains('dual-subs-on'), nativeHidden: getComputedStyle(p.querySelector('.ytp-caption-window-container') || document.body).display,
        txt, box: br && { left: Math.round(br.left - pr2.left), bottom: Math.round(pr2.bottom - br.bottom), w: Math.round(br.width), h: Math.round(br.height), playerW: Math.round(pr2.width) },
        cache: NS.cache.stats,
      };
    })()`, 120000);
    console.log(JSON.stringify(r, null, 1));
    console.log('page errors:', errors.length ? errors.slice(0, 6) : 'none');
  } finally {
    clearTimeout(killer);
    await b.close();
  }
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
