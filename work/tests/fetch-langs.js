// Fetch YouTube's translation of one video's captions into several languages, slowly, for screenshots.
// Usage: node fetch-langs.js <videoId> <gap seconds> <tlang> [tlang ...]
// Saves work/fixtures/<videoId>.<lang>.<tlang>.json. Stops at the first 429 (rate limit) so the IP is not penalised.
'use strict';
const fs = require('fs');
const path = require('path');
const { launch, sleep } = require('./pipe-chrome');
const [videoId, gapArg, ...tlangs] = process.argv.slice(2);
const gap = Number(gapArg || 90) * 1000;
const dir = path.join(__dirname, '..', 'fixtures');

(async () => {
  const b = await launch(null);
  try {
    const page = await b.newPage('about:blank');
    const caught = [];
    page.on((m) => { if (m.method === 'Network.responseReceived' && m.params.response.url.includes('/api/timedtext') && !m.params.response.url.includes('tlang=')) caught.push({ id: m.params.requestId, url: m.params.response.url }); });
    await page.send('Network.enable');
    await page.send('Page.navigate', { url: 'https://www.youtube.com/watch?v=' + videoId });
    await sleep(6000);
    const title = await page.evaluate(`(async () => {
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      let p = null, pr = null;
      for (let i = 0; i < 60; i++) { p = document.querySelector('#movie_player'); pr = p && p.getPlayerResponse && p.getPlayerResponse(); if (pr && pr.videoDetails && !p.classList.contains('ad-showing')) break; await sleep(500); }
      p.mute(); p.playVideo(); await sleep(1500);
      if (!p.isSubtitlesOn()) p.toggleSubtitlesOn();
      await sleep(4000); p.pauseVideo();
      return pr.videoDetails.title;
    })()`, 90000);
    const hit = caught[caught.length - 1];
    if (!hit) throw new Error('no caption request seen');
    const r0 = await page.send('Network.getResponseBody', { requestId: hit.id });
    const orig = JSON.parse(r0.base64Encoded ? Buffer.from(r0.body, 'base64').toString('utf8') : r0.body);
    const lang = new URL(hit.url).searchParams.get('lang');
    for (let i = 0; i < tlangs.length; i++) {
      const tl = tlangs[i];
      const file = path.join(dir, `${videoId}.${lang}.${tl}.json`);
      if (fs.existsSync(file) && JSON.parse(fs.readFileSync(file, 'utf8')).trans) { console.log('have', tl); continue; }
      const u = new URL(hit.url);
      u.searchParams.set('tlang', tl);
      const res = await page.evaluate(`(async () => { const r = await fetch(${JSON.stringify(u.href)}, { credentials: 'include' }); const t = await r.text(); return { status: r.status, text: r.status === 200 ? t : '' }; })()`, 60000);
      console.log(new Date().toLocaleTimeString(), tl, res.status);
      if (res.status === 429) { console.log('rate limited: stopping'); break; }
      if (res.status === 200) fs.writeFileSync(file, JSON.stringify({ videoId, title, origLang: lang, transLang: tl, orig, trans: JSON.parse(res.text) }));
      if (i < tlangs.length - 1) await sleep(gap);
    }
  } finally {
    await b.close();
  }
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
