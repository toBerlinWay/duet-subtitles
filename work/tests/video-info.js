// Print a video's caption tracks and the first lines of its captions (no translation requested).
// Usage: node video-info.js <videoId> [save fixture as <videoId>.<lang>.<tlang>.json without translation: tlang]
'use strict';
const fs = require('fs');
const path = require('path');
const { launch, sleep } = require('./pipe-chrome');
const [videoId, saveTlang] = process.argv.slice(2);

(async () => {
  const b = await launch(null);
  try {
    const page = await b.newPage('about:blank');
    const caught = [];
    page.on((m) => { if (m.method === 'Network.responseReceived' && m.params.response.url.includes('/api/timedtext') && !m.params.response.url.includes('tlang=')) caught.push({ id: m.params.requestId, url: m.params.response.url }); });
    await page.send('Network.enable');
    await page.send('Page.navigate', { url: 'https://www.youtube.com/watch?v=' + videoId });
    await sleep(6000);
    const info = await page.evaluate(`(async () => {
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      let p = null, pr = null;
      for (let i = 0; i < 60; i++) { p = document.querySelector('#movie_player'); pr = p && p.getPlayerResponse && p.getPlayerResponse(); if (pr && pr.videoDetails && !p.classList.contains('ad-showing')) break; await sleep(500); }
      p.mute(); p.playVideo(); await sleep(1500);
      if (!p.isSubtitlesOn()) p.toggleSubtitlesOn();
      await sleep(4000);
      p.pauseVideo();
      const tr = (pr.captions && pr.captions.playerCaptionsTracklistRenderer.captionTracks) || [];
      return { title: pr.videoDetails.title, author: pr.videoDetails.author, seconds: pr.videoDetails.lengthSeconds, tracks: tr.map(t => t.languageCode + (t.kind ? ':' + t.kind : '') + ' ' + (t.name && t.name.simpleText || '')), current: (p.getOption('captions', 'track') || {}).languageCode };
    })()`, 90000);
    console.log(JSON.stringify(info, null, 1));
    const hit = caught[caught.length - 1];
    if (hit) {
      const r = await page.send('Network.getResponseBody', { requestId: hit.id });
      const json = JSON.parse(r.base64Encoded ? Buffer.from(r.body, 'base64').toString('utf8') : r.body);
      const evs = (json.events || []).filter((e) => e.segs);
      console.log('events', evs.length);
      for (const e of evs.slice(0, 40)) console.log((e.tStartMs / 1000).toFixed(1).padStart(6), e.segs.map((s) => s.utf8).join('').replace(/\n/g, ' / '));
      if (saveTlang) {
        const u = new URL(hit.url);
        const file = path.join(__dirname, '..', 'fixtures', `${videoId}.${u.searchParams.get('lang')}.${saveTlang}.json`);
        fs.writeFileSync(file, JSON.stringify({ videoId, title: info.title, origLang: u.searchParams.get('lang'), transLang: saveTlang, orig: json, trans: null }));
        console.log('saved fixture', path.basename(file));
      }
    } else console.log('no caption request seen');
  } finally {
    await b.close();
  }
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
