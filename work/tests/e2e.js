// End-to-end test in an isolated, headless Chrome with the extension loaded.
// Usage: node e2e.js [videoId] [ui language]
// Translated captions are answered from work/fixtures (so the test does not use up YouTube's rate limit).
'use strict';
const fs = require('fs');
const path = require('path');
const { launch, sleep } = require('./pipe-chrome');

const videoId = process.argv[2] || 'U30xZxf_9aw';
const uiLang = process.argv[3] || 'en-US';
const ext = path.join(__dirname, '..', '..', 'extension');
const fixtureDir = path.join(__dirname, '..', 'fixtures');
const fx = JSON.parse(fs.readFileSync(path.join(fixtureDir, fs.readdirSync(fixtureDir).find((f) => f.startsWith(videoId + '.'))), 'utf8'));
const TL = fx.transLang === 'zh-Hans' ? 'zh-Hant' : fx.transLang;
const EXPECT_UI = { 'zh-TW': '使用說明', 'zh-CN': '使用说明', ja: '使い方', ko: '사용 방법', de: 'Anleitung', fr: 'Mode d\u2019emploi', es: 'Cómo usar', pt: 'Como usar' };

const results = [];
const t0 = Date.now();
const check = (name, ok, detail) => { results.push({ name, ok }); console.log((ok ? 'PASS  ' : 'FAIL  ') + '[' + Math.round((Date.now() - t0) / 1000) + 's] ' + name + (detail !== undefined ? '  — ' + detail : '')); };

(async () => {
  const b = await launch(ext, { lang: uiLang });
  const killer = setTimeout(async () => { console.log('FAILED: overall timeout'); try { await b.close(); } catch (e) { /* ignore */ } process.exit(3); }, 9 * 60 * 1000);
  try {
    const page = await b.newPage('about:blank');
    await page.send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false });
    const errors = [];
    const asked = [];   // translation requests: lang|kind|tlang
    const body = fx.trans ? Buffer.from(JSON.stringify(fx.trans)).toString('base64') : null;
    page.on((m) => {
      if (m.method === 'Runtime.exceptionThrown') {
        const d = m.params.exceptionDetails;
        const text = (d.exception && d.exception.description) || d.text || '';
        if (/dual|__dualSubs|chrome-extension/i.test(text + JSON.stringify(d.stackTrace || {}))) errors.push(text.slice(0, 200));
      }
      if (m.method !== 'Fetch.requestPaused') return;
      const url = m.params.request.url;
      if (url.includes('tlang=')) {
        const q = new URL(url).searchParams;
        asked.push([q.get('lang'), q.get('kind') || '', q.get('tlang')].join('|'));
        if (body) { page.send('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'application/json; charset=UTF-8' }], body }).catch(() => {}); return; }
      }
      page.send('Fetch.continueRequest', { requestId: m.params.requestId }).catch(() => {});
    });
    await page.send('Fetch.enable', { patterns: [{ urlPattern: '*api/timedtext*', requestStage: 'Request' }] });

    const R = (expr) => `(() => { const root = document.getElementById('dual-subs-host') && document.getElementById('dual-subs-host').shadowRoot; return (${expr}); })()`;
    // Change some settings, keeping the rest (like the extension itself does). Nested objects are merged one level deep.
    const setSettings = async (obj) => {
      await page.evaluate(`(() => {
        const cur = window.__dualSubs.page.settings();
        const add = ${JSON.stringify(obj)};
        for (const [k, v] of Object.entries(add)) cur[k] = v && typeof v === 'object' && !Array.isArray(v) && cur[k] && typeof cur[k] === 'object' ? Object.assign(cur[k], v) : v;
        cur.rev = Date.now();
        document.dispatchEvent(new CustomEvent('dualsubs:save', { detail: JSON.stringify(cur) }));
        return true;
      })()`);
      await sleep(600);
    };
    const pt = (sel) => page.evaluate(R(`(() => { const el = root && root.querySelector(${JSON.stringify(sel)}); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, top: r.top, bottom: r.bottom, left: r.left, right: r.right }; })()`));
    const mouse = async (type, p, extra) => page.send('Input.dispatchMouseEvent', Object.assign({ type, x: p.x, y: p.y, button: 'left', clickCount: 1 }, extra || {}));
    const click = async (sel) => { const p = await pt(sel); if (!p) return false; await mouse('mouseMoved', p); await mouse('mousePressed', p); await mouse('mouseReleased', p); await sleep(450); return true; };
    const press = async (k) => {
      const code = 'Key' + k.toUpperCase();
      const vk = k.toUpperCase().charCodeAt(0);
      await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, text: k });
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
      await sleep(450);
    };
    const state = () => page.evaluate(`(() => { const s = window.__dualSubs.page.state; return { track: s.track && { lang: s.track.lang, kind: s.track.kind, vid: s.track.vid }, trans: s.trans && s.trans.lang, transError: s.transError, cues: s.cues && { o: s.cues.o, t: s.cues.t, aligned: s.cues.aligned }, split: window.__dualSubs.split.state.last, cache: window.__dualSubs.cache.stats }; })()`);
    const shown = () => page.evaluate(R(`[...root.querySelectorAll('.line')].filter(l => !l.hidden && root.querySelector('.layer').hidden === false).map(l => { const el = l.querySelector('.txt'); const range = document.createRange(); range.selectNodeContents(el); const rows = new Set([...range.getClientRects()].filter(q => q.width > 0).map(q => Math.round(q.top))).size; return { text: el.textContent, rows, w: Math.round(el.getBoundingClientRect().width), em: parseFloat(getComputedStyle(el).fontSize) }; })`));
    const openVideo = async (t = 0) => {
      await page.send('Page.navigate', { url: 'https://www.youtube.com/watch?v=' + videoId + (t ? '&t=' + t + 's' : '') });
      await sleep(5000);
      return page.evaluate(`(async () => {
        const sleep = ms => new Promise(r => setTimeout(r, ms));
        let p = null, pr = null;
        for (let i = 0; i < 60; i++) { p = document.querySelector('#movie_player'); pr = p && p.getPlayerResponse && p.getPlayerResponse(); if (pr && pr.videoDetails && !p.classList.contains('ad-showing')) break; await sleep(500); }
        if (!pr) return { error: 'player not ready' };
        p.mute(); p.playVideo(); await sleep(1500);
        if (!p.isSubtitlesOn()) p.toggleSubtitlesOn();
        const list = p.getOption('captions', 'tracklist', { includeAsr: true }) || [];
        const asr = list.find(t => t.kind === 'asr');
        const cur = p.getOption('captions', 'track');
        if (${fx.orig.events.some((e) => e.segs && e.segs.some((s) => s.tOffsetMs !== undefined))} && asr && (!cur || cur.kind !== 'asr')) p.setOption('captions', 'track', asr);
        for (let i = 0; i < 40; i++) { await sleep(250); if (window.__dualSubs.page.state.cues) break; }
        await sleep(800);
        return { playerW: p.clientWidth, playerH: p.clientHeight };
      })()`, 90000);
    };
    const seek = (t, play = true) => page.evaluate(`(async () => {
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      const p = document.querySelector('#movie_player'); p.seekTo(${t}, true); ${play ? 'p.playVideo();' : ''}
      const v = p.querySelector('video');
      for (let i = 0; i < 48; i++) { await sleep(250); if (${play ? 'p.getPlayerState() === 1 && v.currentTime > ' + (t + 0.3) : 'Math.abs(v.currentTime - ' + t + ') < 0.5'}) break; }
      await sleep(400); p.pauseVideo(); await sleep(250);
      return p.getCurrentTime();
    })()`, 60000);

    // ---------- 0. settings + open ----------
    // start clean: no remembered translations (IndexedDB) and default settings
    await page.send('Storage.clearDataForOrigin', { origin: 'https://www.youtube.com', storageTypes: 'indexeddb,local_storage' }).catch(() => {});
    await page.send('Page.navigate', { url: 'https://www.youtube.com/' });
    await sleep(3500);
    check('content scripts load on YouTube', await page.evaluate(`!!(window.__dualSubs && window.__dualSubs.page && window.__dualSubs.split)`));
    await page.evaluate(`(() => { document.dispatchEvent(new CustomEvent('dualsubs:save', { detail: JSON.stringify({ rev: Date.now() }) })); return true; })()`);   // back to defaults
    await sleep(600);
    await setSettings({ enabled: true, target: TL, mode: 'both', smart: true, pos: { x: 50, y: 8 } });
    const geo = await openVideo();
    if (geo.error) throw new Error(geo.error);
    // a spot on the video, away from the subtitles (top left of the player)
    const plRect = await page.evaluate(`(() => { const r = document.querySelector('#movie_player').getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; })()`);
    const pl0 = () => ({ x: plRect.left + 60, y: plRect.top + 60 });
    let st = await state();
    check('captions captured from the player', !!st.track && st.track.vid === videoId, JSON.stringify(st.track));
    check('translation loaded', st.trans === TL && asked.length >= 1, 'trans ' + st.trans + ', requests ' + asked.length);
    check('cut sentence by sentence (real pixel widths)', st.split && st.split.reason === 'ok' && st.split.px === true && st.cues.aligned, JSON.stringify(st.split));
    check('YouTube\u2019s own captions hidden while ours show', await page.evaluate(`(() => { const p = document.querySelector('#movie_player'); const c = p.querySelector('.ytp-caption-window-container'); return p.classList.contains('dual-subs-on') && (!c || getComputedStyle(c).display === 'none'); })()`));

    // ---------- 1. what is on screen matches the cues ----------
    const cuesO = st.cues.o;
    const longs = cuesO.filter((c) => c.end - c.start >= 3 && c.start > 2 && c.start < 80);
    const sampleAt = longs.filter((c, i) => i % Math.max(1, Math.floor(longs.length / 6)) === 0).slice(0, 6);
    let match = 0;
    let both = 0;
    let tooWide = 0;
    let lopsidedBalance = 0;
    let rowsMax = 0;
    for (const c of sampleAt) {
      await seek(c.start + 0.5);
      const lines = await shown();
      const i = cuesO.indexOf(c);
      if (lines[0] && lines[0].text === c.content) match++;
      if (lines.length === 2 && st.cues.t && lines[1].text === st.cues.t[i].content) both++;
      for (const l of lines) {
        rowsMax = Math.max(rowsMax, l.rows);
        if (l.w > 34 * l.em + 16) tooWide++;
      }
    }
    check('original line = the cue for that moment', match === sampleAt.length, match + '/' + sampleAt.length);
    check('translation line = the same sentence', !fx.trans || both === sampleAt.length, both + '/' + sampleAt.length);
    check('no line wider than 34 characters', tooWide === 0, tooWide + ' too wide');
    check('nothing longer than two rows', rowsMax <= 2, 'max ' + rowsMax + ' rows');
    void lopsidedBalance;

    // ---------- 2. seeking while paused updates at once ----------
    const a = sampleAt[1];
    const bq = sampleAt[2];
    const quick = await page.evaluate(`(async () => {
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      const p = document.querySelector('#movie_player'); p.pauseVideo();
      const read = () => { const r = document.getElementById('dual-subs-host').shadowRoot.querySelector('.txt'); return r ? r.textContent : ''; };
      p.seekTo(${a.start + 0.6}, true); await sleep(450); const x = read();
      p.seekTo(${bq.start + 0.6}, true); await sleep(450); const y = read();
      return [x, y];
    })()`);
    check('seeking while paused updates within half a second', quick[0] === a.content && quick[1] === bq.content);

    // ---------- 3. hovering freezes the text ----------
    await seek(a.start + 0.3, false);
    const boxPt = await pt('.txt');
    await mouse('mouseMoved', boxPt);
    await sleep(200);
    const hov = await page.evaluate(`window.__dualSubs.page.debug().hovering`);
    // jump past the end of this sentence while the pointer is on it
    await page.evaluate(`(() => { const p = document.querySelector('#movie_player'); p.seekTo(${a.end + 0.8}, true); return true; })()`);
    await sleep(900);
    const frozen = (await shown())[0];
    await mouse('mouseMoved', { x: pl0().x, y: pl0().y });
    await sleep(700);
    const after = (await shown())[0];
    check('pointing at the subtitles freezes them; moving away resumes', hov && frozen && frozen.text === a.content && after && after.text !== a.content, 'hovering ' + hov + ': ' + (frozen && frozen.text.slice(0, 30)) + ' → ' + (after && after.text.slice(0, 30)));

    // ---------- 4. menu and panels ----------
    await seek(sampleAt[2].start + 0.4, false);
    await mouse('mouseMoved', await pt('.txt'));
    const navOpened = await page.evaluate(R(`!!root.querySelector('.nav button[data-panel="trans"]')`));
    check('menu button opens the three icons', navOpened);
    await click('.nav button[data-panel="trans"]');
    const tp = await page.evaluate(R(`(() => { const pn = root.querySelector('.panel'); const bar = root.querySelector('.bar').getBoundingClientRect(); const box = root.querySelector('.box').getBoundingClientRect(); const r = pn.getBoundingClientRect(); const pl = document.querySelector('#movie_player').getBoundingClientRect();
      const overlap = (x, y) => !(x.right <= y.left || x.left >= y.right || x.bottom <= y.top || x.top >= y.bottom);
      return { open: !pn.hidden && pn.dataset.kind === 'trans', langs: root.querySelectorAll('.lang').length, cur: (root.querySelector('.lang.cur') || {}).textContent || '', coversBar: overlap(r, bar), coversSubs: overlap(r, box), inside: r.top >= pl.top && r.bottom <= pl.bottom + 1 && r.left >= pl.left && r.right <= pl.right + 1 }; })()`));
    check('translate panel: language list with the current one marked', tp.open && tp.langs > 20 && !!tp.cur, tp.langs + ' languages, current ' + tp.cur);
    check('panel does not cover the toolbar or the subtitles, stays inside the player', !tp.coversBar && !tp.coversSubs && tp.inside, JSON.stringify({ coversBar: tp.coversBar, coversSubs: tp.coversSubs, inside: tp.inside }));

    // typing in the search box: filters the list, does not trigger YouTube or our shortcuts
    const tBefore = await page.evaluate(`document.querySelector('#movie_player').getCurrentTime()`);
    await click('.search');
    await press('f');
    await press('r');
    const filtered = await page.evaluate(R(`[...root.querySelectorAll('.lang')].map(x => ({ code: x.dataset.code, name: x.textContent.toLowerCase() }))`));
    await press('k');   // YouTube's play/pause key: must only type into the box
    await press('d');   // our "next sentence" key: same
    const typed = await page.evaluate(R(`({ q: root.querySelector('.search').value, state: document.querySelector('#movie_player').getPlayerState(), t: document.querySelector('#movie_player').getCurrentTime() })`));
    check('typing in the search box filters languages and does not trigger shortcuts', typed.q === 'frkd' && filtered.length >= 1 && filtered.some((x) => x.code === 'fr') && filtered.every((x) => x.code.startsWith('fr') || x.name.includes('fr')) && typed.state !== 1 && Math.abs(typed.t - tBefore) < 0.5, JSON.stringify({ q: typed.q, filtered: filtered.map((x) => x.code), state: typed.state }));
    await page.evaluate(R(`(() => { const s = root.querySelector('.search'); s.value = ''; s.dispatchEvent(new Event('input')); s.blur(); return true; })()`));

    // pick another language -> asks YouTube for that one
    const asks0 = asked.length;
    await page.evaluate(R(`(() => { const b = root.querySelector('.lang[data-code="fr"]'); if (b) b.click(); return !!b; })()`));
    await sleep(1500);
    st = await state();
    check('picking a language loads that translation', asked.slice(asks0).some((x) => x.endsWith('|fr')) && st.trans === 'fr', 'now ' + st.trans + ', new requests ' + asked.slice(asks0).join(','));
    await setSettings({ target: TL });
    await sleep(800);

    // modes
    await page.evaluate(R(`(() => { const b = root.querySelector('.seg button[data-mode="trans"]'); b && b.click(); return true; })()`));
    await sleep(400);
    let lines = await shown();
    const transTexts = new Set(((await state()).cues.t || []).map((c) => c.content));
    check('mode "translation": only the translation line', lines.length === 1 && transTexts.has(lines[0].text), JSON.stringify(lines.map((l) => l.text.slice(0, 25))));
    await page.evaluate(R(`(() => { const b = root.querySelector('.seg button[data-mode="orig"]'); b && b.click(); return true; })()`));
    await sleep(400);
    lines = await shown();
    check('mode "original": only the original line', lines.length === 1 && cuesO.some((c) => c.content === lines[0].text), JSON.stringify(lines.map((l) => l.text.slice(0, 25))));
    await page.evaluate(R(`(() => { const b = root.querySelector('.seg button[data-mode="both"]'); b && b.click(); return true; })()`));
    await sleep(400);

    // smart split off / on
    await page.evaluate(R(`(() => { const b = root.querySelector('.panel .switch'); b && b.click(); return true; })()`));
    await sleep(700);
    st = await state();
    const offOk = st.cues && !st.cues.aligned;
    await page.evaluate(R(`(() => { const b = root.querySelector('.panel .switch'); b && b.click(); return true; })()`));
    await sleep(700);
    st = await state();
    check('sentence-by-sentence switch: off shows YouTube\u2019s lines, on cuts again', offOk && st.cues.aligned);

    // style panel
    await click('.nav button[data-panel="style"]');
    const sizeBefore = (await shown())[0].em;
    await page.evaluate(R(`(() => { const r = root.querySelector('.panel .track .slide'); if (!r) return false; r.value = String(Number(r.value) + 4); r.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`));
    await sleep(700);
    const sizeAfter = (await shown())[0].em;
    check('style panel: the size slider makes the text bigger', sizeAfter > sizeBefore, sizeBefore + 'px → ' + sizeAfter + 'px');
    await page.evaluate(R(`(() => { const b = root.querySelector('.panel .sw[aria-label="#f8c048"]'); b && b.click(); return true; })()`));
    await sleep(400);
    check('style panel: colour applies', await page.evaluate(R(`getComputedStyle(root.querySelector('.txt')).color === 'rgb(248, 192, 72)'`)));

    // help
    await click('.nav button[data-panel="help"]');
    const help = await page.evaluate(R(`(() => { const pn = root.querySelector('.panel'); return { title: pn.querySelector('.head .ttl').textContent, sections: pn.querySelectorAll('h5').length, text: pn.innerText }; })()`));
    const expectTitle = EXPECT_UI[uiLang] || EXPECT_UI[uiLang.split('-')[0]] || 'How to use';
    check('how-to page opens in the browser\u2019s language', help.title === expectTitle && help.sections >= 7 && /Alt/.test(help.text), help.title + ', ' + help.sections + ' sections');
    await click('.panel .head .x');
    check('how-to page closes', await page.evaluate(R(`root.querySelector('.panel').hidden`)));

    // clicking elsewhere (on the video) closes the menu
    await click('.nav button[data-panel="style"]');
    await mouse('mouseMoved', pl0());
    await mouse('mousePressed', pl0());
    await mouse('mouseReleased', pl0());
    await sleep(400);
    await page.evaluate(`document.querySelector('#movie_player').pauseVideo()`);
    check('clicking elsewhere closes the menu', await page.evaluate(R(`root.querySelector('.panel').hidden`)));

    // ---------- 5. A / S / D ----------
    await page.evaluate(R(`(() => { document.activeElement && document.activeElement.blur && document.activeElement.blur(); return true; })()`));
    st = await state();
    const ref = st.cues.o.indexOf(st.cues.o.find((c) => c.start > 15 && c.end - c.start > 2));
    await seek(st.cues.o[ref].start + 0.5, false);
    const near = (time, start) => time >= start - 0.05 && time <= start + 1.2;
    await press('d');
    const tD = await page.evaluate(`document.querySelector('#movie_player').getCurrentTime()`);
    const flashD = await page.evaluate(R(`root.querySelector('.flash').classList.contains('show') ? root.querySelector('.flash').textContent : ''`));
    await press('a');
    const tA = await page.evaluate(`document.querySelector('#movie_player').getCurrentTime()`);
    await press('s');
    const tS = await page.evaluate(`document.querySelector('#movie_player').getCurrentTime()`);
    await page.evaluate(`document.querySelector('#movie_player').pauseVideo()`);
    check('D: next sentence', near(tD, st.cues.o[ref + 1].start), tD.toFixed(2) + ' vs ' + st.cues.o[ref + 1].start.toFixed(2));
    check('A: back to the previous sentence', near(tA, st.cues.o[ref].start), tA.toFixed(2) + ' vs ' + st.cues.o[ref].start.toFixed(2));
    check('S: replay this sentence', near(tS, st.cues.o[ref].start), tS.toFixed(2));
    check('a short hint flashes on screen', /D/.test(flashD), flashD);
    const hasSearch = await page.evaluate(`(() => { const i = document.querySelector('input[name="search_query"]'); if (!i) return false; i.focus(); return document.activeElement === i; })()`);
    if (hasSearch) {
      const before = await page.evaluate(`document.querySelector('#movie_player').getCurrentTime()`);
      await press('d');
      const r = await page.evaluate(`(() => { const i = document.querySelector('input[name="search_query"]'); const v = i.value; i.value = ''; i.blur(); return { v, t: document.querySelector('#movie_player').getCurrentTime() }; })()`);
      check('typing in YouTube\u2019s search box does not jump', Math.abs(r.t - before) < 0.3 && r.v.includes('d'), JSON.stringify(r));
    }

    // ---------- 6. drag with snap lines ----------
    await seek(sampleAt[2].start + 0.4, false);
    await mouse('mouseMoved', await pt('.txt'));
    await sleep(300);
    const handle = await pt('.handle');
    const pl = await page.evaluate(`(() => { const r = document.querySelector('#movie_player').getBoundingClientRect(); return { left: r.left, width: r.width, top: r.top, height: r.height }; })()`);
    const box0 = await pt('.box');
    const dx = pl.left + pl.width / 2 + 6 - box0.x;
    await mouse('mouseMoved', handle);
    await mouse('mousePressed', handle);
    for (let i = 1; i <= 6; i++) await mouse('mouseMoved', { x: handle.x + dx * i / 6, y: handle.y - 70 * i / 6 }, { buttons: 1 });
    await sleep(200);
    const during = await page.evaluate(R(`(() => { const box = root.querySelector('.box').getBoundingClientRect(); const pr = document.querySelector('#movie_player').getBoundingClientRect(); const v = root.querySelector('.guide.v'); return { off: Math.round(box.left + box.width / 2 - (pr.left + pr.width / 2)), guide: getComputedStyle(v).display, gw: v.offsetWidth }; })()`));
    await mouse('mouseReleased', { x: handle.x + dx, y: handle.y - 70 });
    await sleep(500);
    const guidesLeft = await page.evaluate(R(`[...root.querySelectorAll('.guide')].filter(g => getComputedStyle(g).display !== 'none').length`));
    check('dragging near the centre snaps to it, with a 1 px guide line', Math.abs(during.off) <= 1 && during.guide === 'block' && during.gw === 1, JSON.stringify(during));
    check('guide line disappears on release', guidesLeft === 0);

    // panel flips below when the subtitles are at the top
    await setSettings({ pos: { x: 50, y: 82 } });
    await page.evaluate(`window.__dualSubs.page.redraw(true)`);
    await mouse('mouseMoved', await pt('.txt'));
    await click('.nav button[data-panel="trans"]');
    const flip = await page.evaluate(R(`(() => { const pn = root.querySelector('.panel').getBoundingClientRect(); const box = root.querySelector('.box').getBoundingClientRect(); const pr = document.querySelector('#movie_player').getBoundingClientRect(); return { below: pn.top >= box.bottom, inside: pn.bottom <= pr.bottom + 1, boxTop: Math.round(box.top - pr.top) }; })()`));
    check('subtitles near the top: the panel opens below them', flip.below && flip.inside, JSON.stringify(flip));

    // ---------- 7. export ----------
    const dl = path.join(b.profileDir, 'downloads');
    fs.mkdirSync(dl, { recursive: true });
    await b.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dl, eventsEnabled: true });
    const clicked = Date.now();
    await page.evaluate(R(`(() => { root.querySelector('[data-action="export"]').click(); return true; })()`));
    let file = null;
    for (let i = 0; i < 20 && !file; i++) { await sleep(400); file = fs.readdirSync(dl).find((f) => f.endsWith('.srt') && fs.statSync(path.join(dl, f)).mtimeMs >= clicked - 1500) || null; }
    if (file) {
      st = await state();
      const blocks = fs.readFileSync(path.join(dl, file), 'utf8').replace(/^\uFEFF/, '').trim().split('\r\n\r\n');
      const two = blocks.filter((x) => x.split('\r\n').length === 4).length;
      check('export: one block per sentence, with original and translation', blocks.length === st.cues.o.filter((c) => c.content).length && two >= blocks.length - 2 && /^1\r\n\d\d:\d\d:\d\d,\d{3} --> /.test(blocks[0]), file + ': ' + blocks.length + ' blocks, ' + two + ' with both lines');
    } else check('export saves a file', false);
    await setSettings({ pos: { x: 50, y: 8 } });

    // ---------- 8. settings persist, translation asked only once ----------
    const asks1 = asked.filter((x) => x.endsWith('|' + TL)).length;
    await openVideo();
    st = await state();
    const sizeNow = (await page.evaluate(`window.__dualSubs.page.state.cues ? 1 : 0`)) && (await shown())[0];
    check('settings are kept after reloading the page', !!sizeNow && Math.abs(sizeNow.em - sizeAfter) < 0.5, (sizeNow && sizeNow.em) + 'px');
    check('the same translation is not asked from YouTube again', asked.filter((x) => x.endsWith('|' + TL)).length === asks1 && st.cache.stored >= 1, 'requests for ' + TL + ': ' + asks1 + ' → ' + asked.filter((x) => x.endsWith('|' + TL)).length + ', ' + JSON.stringify(st.cache));

    // ---------- 9. turning it off ----------
    await setSettings({ enabled: false });
    await sleep(400);
    const off = await page.evaluate(R(`(() => { const p = document.querySelector('#movie_player'); const c = p.querySelector('.ytp-caption-window-container'); return { hidden: root.querySelector('.layer').hidden, native: !c || getComputedStyle(c).display !== 'none' }; })()`));
    check('switching it off hides ours and brings back YouTube\u2019s captions', off.hidden && off.native, JSON.stringify(off));
    await setSettings({ enabled: true, orig: { size: 20, color: '#ffffff' }, trans: { size: 20 } });

    check('no errors from the extension', errors.length === 0, errors.slice(0, 2).join(' | ') || 'none');
  } finally {
    clearTimeout(killer);
    await b.close();
  }
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed` + (failed.length ? '; failed: ' + failed.map((f) => f.name).join(' / ') : ''));
  process.exitCode = failed.length ? 1 : 0;
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
