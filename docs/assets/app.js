// Duet project page: language switching and the live duet score.
// Data: window.DUET_I18N (page text), window.DUET_DEMO (comparison diagram), window.DUET_SCORE (trailer lines).
(() => {
  'use strict';
  const I18N = window.DUET_I18N;
  const DEMO = window.DUET_DEMO;
  const SCORE = window.DUET_SCORE;
  // Chrome Web Store listing: fill in once it is live. Until then the install buttons point to GitHub.
  const STORE_URL = 'https://chromewebstore.google.com/detail/duet-sentence-aligned-dua/mdobpjnhipalmgegmcgbphfedmbmdejf';
  const REPO = 'https://github.com/toBerlinWay/duet-subtitles';

  const LANGS = [
    ['en', 'English', 'en', 'en'],
    ['zh-CN', '简体中文', 'zh_CN', 'zh-Hans'],
    ['zh-TW', '繁體中文', 'zh_TW', 'zh-Hant'],
    ['ja', '日本語', 'ja', 'ja'],
    ['ko', '한국어', 'ko', 'ko'],
    ['de', 'Deutsch', 'de', 'de'],
    ['fr', 'Français', 'fr', 'fr'],
    ['es', 'Español', 'es', 'es'],
    ['pt-BR', 'Português', 'pt_BR', 'pt-BR'],
  ].map(([code, name, shots, html]) => ({ code, name, shots, html }));
  // part names in the score, by YouTube language code: full name, short name (later systems), html lang
  const PART = {
    en: ['English', 'Eng.', 'en'], ja: ['日本語', '日', 'ja'], 'zh-Hans': ['简体中文', '简', 'zh-Hans'], 'zh-Hant': ['繁體中文', '繁', 'zh-Hant'],
    ko: ['한국어', '한', 'ko'], de: ['Deutsch', 'Dt.', 'de'], fr: ['Français', 'Fr.', 'fr'], es: ['Español', 'Esp.', 'es'], pt: ['Português', 'Port.', 'pt-BR'],
  };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let lang = 'en';
  const t = (k) => (I18N[lang] && I18N[lang][k] != null ? I18N[lang][k] : I18N.en[k]);

  // ---------- language ----------
  const match = (want) => {
    if (!want) return null;
    const w = String(want).toLowerCase();
    if (/^zh-(tw|hk|mo|hant)/.test(w)) return 'zh-TW';
    if (/^zh/.test(w)) return 'zh-CN';
    if (/^pt/.test(w)) return 'pt-BR';
    const base = w.split('-')[0];
    const hit = LANGS.find((l) => l.code.toLowerCase() === w || l.code.toLowerCase() === base);
    return hit ? hit.code : null;
  };
  const saved = {
    get() { try { return localStorage.getItem('duet-lang'); } catch (e) { return null; } },
    set(v) { try { localStorage.setItem('duet-lang', v); } catch (e) { /* private window */ } },
  };
  const initial = () => {
    const q = new URLSearchParams(location.search).get('lang');
    return match(q) || match(saved.get()) || (navigator.languages || [navigator.language]).map(match).find(Boolean) || 'en';
  };
  // the hero title may contain one <em>; everything else is text
  const titleHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/&lt;(\/?)em&gt;/g, '<$1em>');
  const stripKey = (s) => s.replace(/\s*[(（][ASD][)）]\s*$/, '');

  const applyText = () => {
    const L = LANGS.find((l) => l.code === lang);
    document.documentElement.lang = L.html;
    document.title = t('pageTitle');
    $('meta[name="description"]').setAttribute('content', t('metaDesc'));
    $('#lang').value = lang;
    for (const e of $$('[data-i]')) e.textContent = t(e.dataset.i);
    for (const e of $$('[data-i-html]')) e.innerHTML = titleHtml(t(e.dataset.iHtml));
    for (const e of $$('[data-i-alt]')) e.alt = t(e.dataset.iAlt);
    for (const e of $$('[data-i-strip]')) e.textContent = stripKey(t(e.dataset.iStrip));
    for (const e of $$('[data-i-label]')) { e.setAttribute('aria-label', t(e.dataset.iLabel)); e.title = t(e.dataset.iLabel); }
    for (const e of $$('[data-shot]')) e.src = `assets/shots/${L.shots}/${e.dataset.shot}.webp`;
    for (const a of $$('.install')) {
      a.href = STORE_URL || REPO + '#install';
      $('.install-label', a).textContent = STORE_URL ? t('install') : t('installSoon');
    }
  };

  // ---------- engraving ----------
  const NO_SPACE = /^(ja|zh)/i;
  const PAD = 18;        // space inside a bar, left and right
  const STAFF_Y = 26;    // the staff line's height inside a voice (room above it for note stems)
  const words = (text, lng) => {
    if (NO_SPACE.test(lng) && window.Intl && Intl.Segmenter) {
      const out = [];
      for (const s of new Intl.Segmenter(lng, { granularity: 'word' }).segment(text)) {
        if (!s.isWordLike && out.length) out[out.length - 1] += s.segment;
        else out.push(s.segment);
      }
      return out;
    }
    return text.split(/\s+/).filter(Boolean);
  };
  const voice = (cls, text, lng, opts = {}) => {
    const v = el('div', 'voice ' + cls);
    v.append(el('div', 'notes'));
    const p = el('p', 'lyric');
    p.lang = lng;
    const ws = words(text, lng);
    ws.forEach((w, k) => {
      p.append(el('span', 'w', w));
      if (!NO_SPACE.test(lng) && k < ws.length - 1) p.append(' ');
    });
    if (opts.wrong) p.classList.add('wrong');
    if (opts.mark) { const m = el('sup', 'mark', opts.mark); m.setAttribute('aria-hidden', 'true'); p.append(m); }
    v.append(p);
    return v;
  };
  const brace = () => {
    const ns = 'http://www.w3.org/2000/svg';
    const s = document.createElementNS(ns, 'svg');
    s.setAttribute('class', 'brace');
    s.setAttribute('viewBox', '0 0 12 100');
    s.setAttribute('preserveAspectRatio', 'none');
    s.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', 'M11 0C3 3 7 30 1.5 50C7 70 3 97 11 100C7 92 9.5 70 5 50C9.5 30 7 8 11 0Z');
    s.append(p);
    return s;
  };
  const fmtTime = (sec) => Math.floor(sec / 60) + ':' + String(Math.floor(sec % 60)).padStart(2, '0');

  // items: [{ o, t, tl, tc?, wrong?, mark? }]; draws systems (rows of bars) into host, justified like a printed score
  const engrave = (host, items, parts) => {
    host.textContent = '';
    const W = host.clientWidth;
    const narrow = W < 620;
    const gutter = narrow ? 46 : 118;
    const avail = Math.max(160, W - gutter);
    const mk = (it) => {
      const b = el('div', 'bar');
      if (it.tc) b.append(el('span', 'tc', it.tc));
      b.append(voice('up', it.o, 'en'), voice('low', it.t, it.tl, it));
      return b;
    };
    // natural width of each bar: its longer line on one row
    const probe = el('div', 'system probe');
    host.append(probe);
    const bars = items.map((it, i) => { const b = mk(it); b.dataset.i = i; probe.append(b); return b; });
    const natural = bars.map((b) => Math.ceil(Math.max(...$$('.lyric', b).map((p) => p.getBoundingClientRect().width))) + PAD * 2 + 2);
    probe.remove();
    // fill systems left to right
    const rows = [];
    let row = [];
    let used = 0;
    natural.forEach((w, i) => {
      const ww = Math.min(w, avail);
      if (row.length && used + ww > avail) { rows.push({ idx: row, used }); row = []; used = 0; }
      row.push(i);
      used += ww;
    });
    if (row.length) rows.push({ idx: row, used });
    const systems = rows.map((r, ri) => {
      const sys = el('div', 'system');
      const names = el('div', 'parts');
      const full = ri === 0 && !narrow;
      const pu = el('span', 'pn up', full ? parts.o[0] : parts.o[1]);
      const pl = el('span', 'pn low', full ? parts.t[0] : parts.t[1]);
      pl.lang = parts.t[2];
      names.append(pu, pl);
      const staff = el('div', 'staff');
      const last = ri === rows.length - 1 && r.used < avail * 0.62 && rows.length > 1;
      r.idx.forEach((i) => {
        const w = Math.min(natural[i], avail);
        bars[i].style.flex = `${last ? 0 : w} 1 ${w}px`;
        staff.append(bars[i]);
      });
      sys.append(names, brace(), staff);
      host.append(sys);
      return { sys, staff, bars: r.idx.map((i) => bars[i]) };
    });
    // line both voices up across each system, then place the notes and the bar lines
    for (const s of systems) {
      const ups = s.bars.map((b) => $('.voice.up', b));
      ups.forEach((u) => { u.style.minHeight = ''; });
      const hUp = Math.max(...ups.map((u) => u.offsetHeight));
      ups.forEach((u) => { u.style.minHeight = hUp + 'px'; });
      const b0 = s.bars[0];
      const y1 = $('.voice.up', b0).offsetTop + STAFF_Y;
      const y2 = $('.voice.low', b0).offsetTop + STAFF_Y;
      s.sys.style.setProperty('--y1', y1 + 'px');
      s.sys.style.setProperty('--y2', y2 + 'px');
      for (const b of s.bars) placeNotes(b);
    }
    return { bars, systems };
  };
  const placeNotes = (b) => {
    for (const v of $$('.voice', b)) {
      const notes = $('.notes', v);
      notes.textContent = '';
      const p = $('.lyric', v);
      const lh = parseFloat(getComputedStyle(p).lineHeight) || 30;
      const oneLine = p.offsetHeight < lh * 1.5;
      v.classList.toggle('wrapped', !oneLine);
      if (!oneLine) continue;
      for (const w of $$('.w', p)) {
        const n = el('i', 'n');
        n.style.left = (w.offsetLeft + w.offsetWidth / 2) + 'px';
        notes.append(n);
        w._note = n;
      }
    }
  };

  // ---------- the live score ----------
  const player = { i: 0, t0: 0, playing: false, auto: true, raf: 0, inView: true, cues: [], bars: [], systems: [], ph: null };
  const scoreParts = () => {
    const tl = SCORE.langs[lang].tlang;
    return { o: PART.en, t: PART[tl] || [tl, tl, tl], tl: (PART[tl] || [0, 0, tl])[2] };
  };
  const renderScore = () => {
    const parts = scoreParts();
    player.cues = SCORE.langs[lang].cues;
    const r = engrave($('#roll'), player.cues.map((c) => ({ o: c.o, t: c.t, tl: parts.tl, tc: fmtTime(c.s) })), parts);
    player.bars = r.bars;
    player.systems = r.systems;
    player.bars.forEach((b, i) => {
      b.tabIndex = -1;
      b.addEventListener('click', () => { go(i); if (!player.playing) play(); });
    });
    player.ph = el('div', 'ph');
    // the window shows two systems at a time
    const s = player.systems;
    const h = s.length > 1 ? s[1].sys.offsetTop + s[1].sys.offsetHeight - s[0].sys.offsetTop : s[0].sys.offsetHeight;
    $('.score-window').style.height = h + 'px';
    go(Math.min(player.i, player.cues.length - 1), true);
  };
  const go = (i, quiet) => {
    const n = player.cues.length;
    player.i = (i + n) % n;
    player.t0 = performance.now();
    player.bars.forEach((b, k) => b.classList.toggle('on', k === player.i));
    const bar = player.bars[player.i];
    bar.append(player.ph);
    player.ph.style.transform = `translateX(${PAD}px)`;
    $$('.now', $('#roll')).forEach((e) => e.classList.remove('now'));
    const si = player.systems.findIndex((s) => s.bars.includes(bar));
    const top = player.systems[Math.max(0, Math.min(si, player.systems.length - 2))].sys.offsetTop - player.systems[0].sys.offsetTop;
    $('#roll').style.transform = `translateY(${-top}px)`;
    if (!quiet) $('#score').dataset.touched = '1';
  };
  const HOLD = 650;
  const tick = (now) => {
    player.raf = 0;
    if (!player.playing) return;
    const c = player.cues[player.i];
    const dur = Math.max(1300, (c.e - c.s) * 1000);
    const el2 = now - player.t0;
    const p = Math.min(1, el2 / dur);
    const bar = player.bars[player.i];
    const x = PAD + p * (bar.clientWidth - PAD * 2);
    player.ph.style.transform = `translateX(${x}px)`;
    // the word being sung: upper voice by position, lower voice by share of the bar
    for (const v of $$('.voice', bar)) {
      const ws = $$('.w', v);
      let k = 0;
      if (v.classList.contains('up') && !v.classList.contains('wrapped')) {
        ws.forEach((w, j) => { if (w.offsetLeft <= x) k = j; });
      } else k = Math.min(ws.length - 1, Math.floor(p * ws.length));
      ws.forEach((w, j) => {
        const on = j === k && p < 1;
        w.classList.toggle('now', on);
        if (w._note) w._note.classList.toggle('now', on);
      });
    }
    const last = player.i === player.cues.length - 1;
    if (el2 > dur + (last ? 2400 : HOLD)) go(player.i + 1, true);
    player.raf = requestAnimationFrame(tick);
  };
  const setPlayBtn = () => {
    const b = $('[data-act="play"]');
    b.setAttribute('aria-pressed', String(player.playing));
    $('span', b).textContent = player.playing ? t('scorePause') : t('scorePlay');
    b.classList.toggle('playing', player.playing);
  };
  const play = () => {
    player.playing = true;
    player.t0 = performance.now();
    if (!player.raf) player.raf = requestAnimationFrame(tick);
    setPlayBtn();
  };
  const pause = () => {
    player.playing = false;
    if (player.raf) cancelAnimationFrame(player.raf);
    player.raf = 0;
    setPlayBtn();
  };
  const hit = (act) => {
    const b = $(`[data-act="${act}"]`);
    if (!b) return;
    b.classList.remove('hit');
    void b.offsetWidth;
    b.classList.add('hit');
  };
  const act = (a) => {
    if (a === 'play') { player.auto = !player.playing; player.playing ? pause() : play(); return; }
    if (a === 'prev') go(player.i - 1);
    if (a === 'again') go(player.i);
    if (a === 'next') go(player.i + 1);
    hit(a);
    if (!player.playing && !reduced.matches) play();
  };

  // ---------- the comparison ----------
  const renderCompare = () => {
    const d = DEMO[lang] || DEMO.en;
    const tl = d.tlang;
    const parts = { o: PART.en, t: PART[tl] || [tl, tl, tl] };
    const ptl = parts.t[2];
    engrave($('#cmp-before'), [
      { o: DEMO.original.b1, t: d.b1, tl: ptl, wrong: true, mark: '*' },
      { o: DEMO.original.b2, t: d.b2, tl: ptl },
    ], parts);
    engrave($('#cmp-after'), [{ o: DEMO.original.a, t: d.a, tl: ptl }], parts);
  };

  // ---------- wiring ----------
  const renderAll = () => {
    applyText();
    renderScore();
    renderCompare();
    setPlayBtn();
  };
  const sel = $('#lang');
  for (const l of LANGS) sel.add(new Option(l.name, l.code));
  sel.addEventListener('change', () => {
    lang = sel.value;
    saved.set(lang);
    const u = new URL(location.href);
    u.searchParams.set('lang', lang);
    history.replaceState(null, '', u);
    player.i = 0;
    renderAll();
  });
  for (const b of $$('[data-act]')) b.addEventListener('click', () => act(b.dataset.act));
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    const tag = (e.target && e.target.tagName) || '';
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (e.target && e.target.isContentEditable)) return;
    const a = { a: 'prev', s: 'again', d: 'next' }[e.key.toLowerCase()];
    if (a) { e.preventDefault(); act(a); }
  });
  let resizeTimer = 0;
  let lastW = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { renderScore(); renderCompare(); }, 160);
  });
  // stop the score while it is off screen or the tab is hidden; start it again only if it was playing on its own
  const io = new IntersectionObserver((es) => {
    player.inView = es[0].isIntersecting;
    if (!player.inView && player.playing) pause();
    else if (player.inView && player.auto && !player.playing && !reduced.matches && !document.hidden) play();
  }, { threshold: 0.25 });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && player.playing) pause();
    else if (!document.hidden && player.auto && player.inView && !reduced.matches) play();
  });

  lang = initial();
  renderAll();
  io.observe($('#score'));
  if (!reduced.matches) play(); else player.auto = false;
  // the score is measured with the real fonts; measure again once they have loaded
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { renderScore(); renderCompare(); });
})();
