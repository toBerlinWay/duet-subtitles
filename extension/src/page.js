/*
 * Runs inside the YouTube page. It
 *   1. notices the captions the YouTube player loads (and fetches the translation once),
 *   2. cuts them into cues (split.js), and
 *   3. draws both lines over the video, with a small menu for language, style and how-to.
 * Settings are kept by bridge.js (chrome.storage) and arrive here as events.
 */
(() => {
  'use strict';
  const NS = globalThis.__dualSubs;
  if (!NS || NS.page || typeof document === 'undefined') return;
  const { split, cache, i18n, fallback } = NS;
  const t = i18n.t;
  const page = (NS.page = {});

  // ====================================================================
  // helpers
  // ====================================================================

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const debounce = (fn, ms) => { let id = 0; return (...a) => { clearTimeout(id); id = setTimeout(() => fn(...a), ms); }; };

  // Build DOM without innerHTML (YouTube enforces Trusted Types).
  const h = (tag, props, ...kids) => {
    const el = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v === false || v == null) continue;
        if (k === 'class') el.className = v;
        else if (k === 'style') el.style.cssText = v;
        else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : String(kid));
    return el;
  };
  const SVG = 'http://www.w3.org/2000/svg';
  // Icons: each is a list of [element, attributes]; drawn with the current text colour.
  const ICONS = {
    dots: [['circle', { cx: 9, cy: 6, r: 1.6 }], ['circle', { cx: 15, cy: 6, r: 1.6 }], ['circle', { cx: 9, cy: 12, r: 1.6 }],
      ['circle', { cx: 15, cy: 12, r: 1.6 }], ['circle', { cx: 9, cy: 18, r: 1.6 }], ['circle', { cx: 15, cy: 18, r: 1.6 }]],
    chevron: [['path', { d: 'M7 10l5 5 5-5', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]],
    palette: [['path', { d: 'M12 3.5c-4.8 0-8.5 3.6-8.5 8.2 0 4.7 3.8 8.3 8.3 8.3 1.2 0 1.8-.8 1.4-1.8-.4-1 .2-2 1.3-2h1.6c2.4 0 4.4-2 4.4-4.4 0-4.6-3.9-8.3-8.5-8.3z', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linejoin': 'round' }],
      ['circle', { cx: 7.8, cy: 11.4, r: 1.3 }], ['circle', { cx: 10.4, cy: 7.6, r: 1.3 }], ['circle', { cx: 14.8, cy: 7.8, r: 1.3 }]],
    translate: [['path', { d: 'M3.5 5.5h9M8 3.5v2M10.6 5.5c-.7 3.2-2.7 5.8-5.6 7.4M5.4 8.3c1 1.8 2.4 3.3 4.2 4.4', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }],
      ['path', { d: 'M12.5 20.5l4-9.5 4 9.5M14 17h5', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]],
    bubble: [['path', { d: 'M5 4.5h14a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 3.5v-3.5H5A1.5 1.5 0 0 1 3.5 15V6A1.5 1.5 0 0 1 5 4.5z', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linejoin': 'round' }],
      ['path', { d: 'M8 9.5h8M8 12.5h5', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round' }]],
    search: [['circle', { cx: 10.5, cy: 10.5, r: 6, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8 }], ['path', { d: 'M15 15l5 5', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round' }]],
    close: [['path', { d: 'M6 6l12 12M18 6L6 18', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' }]],
    check: [['path', { d: 'M5 12.5l4.5 4.5L19 7.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]],
    download: [['path', { d: 'M12 4v11M7 10.5l5 5 5-5M5 19.5h14', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]],
  };
  const icon = (name, size = 16) => {
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', size);
    svg.setAttribute('height', size);
    svg.setAttribute('fill', 'currentColor');
    svg.setAttribute('aria-hidden', 'true');
    for (const [tag, attrs] of ICONS[name]) {
      const el = document.createElementNS(SVG, tag);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
      svg.append(el);
    }
    return svg;
  };

  // ====================================================================
  // settings (kept by bridge.js in chrome.storage.sync)
  // ====================================================================

  const browserLang = (typeof navigator !== 'undefined' && navigator.language) || 'en';
  const defaultTarget = () => {
    if (/^zh-(TW|HK|MO|Hant)/i.test(browserLang)) return 'zh-Hant';
    if (/^zh/i.test(browserLang)) return 'zh-Hans';
    if (/^he/i.test(browserLang)) return 'iw';
    if (/^pt-PT/i.test(browserLang)) return 'pt-PT';
    return browserLang.split('-')[0].toLowerCase();
  };
  const LINE = { font: '', size: 20, color: '#ffffff', bg: 'rgba(8,8,8,.75)', outline: false, custom: '' };
  const DEFAULTS = { enabled: true, target: defaultTarget(), mode: 'both', smart: true, backup: true, orig: { ...LINE }, trans: { ...LINE }, gap: 4, pos: { x: 50, y: 8 }, rev: 0 };
  const COLOR = /^(#[0-9a-f]{3,8}|rgba?\([\d.,\s%]+\)|transparent)$/i;
  // a font name typed by the user: keep it a plain name so it cannot break out of the CSS
  const cleanFontName = (v) => (typeof v === 'string' ? v.replace(/["'\\;{}<>,\n\r\t]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 64) : '');
  const okLine = (src, def) => ({
    font: typeof (src && src.font) === 'string' ? src.font : def.font,
    size: clamp(Number(src && src.size) || def.size, 10, 60),
    color: src && COLOR.test(src.color) ? src.color : def.color,
    bg: src && COLOR.test(src.bg) ? src.bg : def.bg,
    outline: typeof (src && src.outline) === 'boolean' ? src.outline : def.outline,
    custom: cleanFontName(src && src.custom),
  });
  const okSettings = (src) => {
    const s = src && typeof src === 'object' ? src : {};
    return {
      enabled: typeof s.enabled === 'boolean' ? s.enabled : DEFAULTS.enabled,
      target: typeof s.target === 'string' && s.target ? s.target : DEFAULTS.target,
      mode: ['both', 'trans', 'orig'].includes(s.mode) ? s.mode : DEFAULTS.mode,
      smart: typeof s.smart === 'boolean' ? s.smart : DEFAULTS.smart,
      backup: typeof s.backup === 'boolean' ? s.backup : DEFAULTS.backup,
      orig: okLine(s.orig, LINE),
      trans: okLine(s.trans, LINE),
      gap: clamp(Number.isFinite(Number(s.gap)) ? Number(s.gap) : DEFAULTS.gap, 0, 30),
      pos: { x: clamp(Number(s.pos && s.pos.x) || DEFAULTS.pos.x, 0, 100), y: clamp(Number.isFinite(Number(s.pos && s.pos.y)) ? Number(s.pos.y) : DEFAULTS.pos.y, 0, 100) },
      rev: Number(s.rev) || 0,
    };
  };
  let settings = okSettings(null);
  const saveNow = () => {
    settings.rev = Date.now();
    document.dispatchEvent(new CustomEvent('dualsubs:save', { detail: JSON.stringify(settings) }));
  };
  const save = debounce(saveNow, 400);
  // change(): update settings, save, and redo what depends on them
  const change = (fn, opts = {}) => {
    const before = JSON.stringify([settings.target, settings.mode, settings.smart, settings.backup, settings.orig, settings.trans]);
    fn(settings);
    settings = okSettings(settings);
    save();
    const after = JSON.stringify([settings.target, settings.mode, settings.smart, settings.backup, settings.orig, settings.trans]);
    if (before !== after || opts.force) onSettings();
    else redraw(true);
  };
  document.addEventListener('dualsubs:settings', (e) => {
    let incoming = null;
    try { incoming = JSON.parse(e.detail); } catch (err) { return; }
    if (incoming && settings.rev && Number(incoming.rev) <= settings.rev) return;   // our own save coming back, or an older one
    const next = okSettings(incoming);
    if (JSON.stringify(next) === JSON.stringify(settings)) return;   // our own save coming back: nothing new (and no redraw under the caret)
    settings = next;
    onSettings();
  });

  // ====================================================================
  // capture the captions the player loads
  // ====================================================================

  const state = {
    track: null,     // { key, url, headers, lang, kind, vid, json }
    trans: null,     // { json, lang } for the current track and target
    transError: '',  // 'limited' | 'failed' | ''
    cues: null,      // { o, t, aligned }
    lastText: '',
  };
  page.state = state;

  const rawFetch = window.fetch.bind(window);
  NS.rawFetch = rawFetch;
  const isTimedtext = (url) => typeof url === 'string' && url.includes('/api/timedtext');
  const watchId = () => new URLSearchParams(location.search).get('v');

  const onCaptions = async (url, headers, text) => {
    try {
      if (!location.pathname.startsWith('/watch')) return;
      const u = new URL(url, location.origin);
      if (u.searchParams.get('v') && u.searchParams.get('v') !== watchId()) return;   // a preview player, not the main video
      const fromTranslated = u.searchParams.has('tlang');   // YouTube's own auto-translate is on: we want the original
      u.searchParams.delete('tlang');
      let json = null;
      if (!fromTranslated) { try { json = JSON.parse(text); } catch (e) { json = null; } }
      if (!json || !Array.isArray(json.events)) {
        u.searchParams.set('fmt', 'json3');
        const res = await rawFetch(u.href, { headers: headers || undefined, credentials: 'include' });
        if (!res.ok) return;
        json = await res.json();
      }
      if (!json || !Array.isArray(json.events)) return;
      const key = [u.searchParams.get('v'), u.searchParams.get('lang'), u.searchParams.get('kind') || '', u.searchParams.get('name') || ''].join('|');
      if (state.track && state.track.key === key) return;   // the player often asks twice
      state.track = { key, url: u.href, headers, lang: u.searchParams.get('lang') || '', kind: u.searchParams.get('kind') || '', vid: u.searchParams.get('v'), json };
      state.trans = null;
      state.transError = '';
      loadTranslation();
      rebuild();
    } catch (e) { /* never break the player */ }
  };

  // XMLHttpRequest (what the player uses today)
  const XHR = XMLHttpRequest.prototype;
  const rawOpen = XHR.open;
  const rawSend = XHR.send;
  const rawSetHeader = XHR.setRequestHeader;
  XHR.open = function (method, url, ...rest) {
    this.__dsUrl = isTimedtext(String(url)) ? String(url) : null;
    this.__dsHeaders = null;
    return rawOpen.call(this, method, url, ...rest);
  };
  XHR.setRequestHeader = function (name, value) {
    if (this.__dsUrl) (this.__dsHeaders = this.__dsHeaders || {})[name] = value;
    return rawSetHeader.call(this, name, value);
  };
  XHR.send = function (...args) {
    if (this.__dsUrl) {
      const url = this.__dsUrl;
      this.addEventListener('load', () => {
        if (this.status !== 200) return;
        let text = '';
        try { text = this.responseType === '' || this.responseType === 'text' ? this.responseText : JSON.stringify(this.response); } catch (e) { text = ''; }
        onCaptions(url, this.__dsHeaders, text);
      });
    }
    return rawSend.apply(this, args);
  };
  // fetch (in case the player switches to it)
  window.fetch = function (input, init) {
    const p = rawFetch(input, init);
    try {
      const url = typeof input === 'string' ? input : input && input.url;
      if (isTimedtext(url)) {
        p.then((res) => { if (res.ok) res.clone().text().then((text) => onCaptions(url, null, text)).catch(() => {}); }).catch(() => {});
      }
    } catch (e) { /* ignore */ }
    return p;
  };

  // ====================================================================
  // translation
  // ====================================================================

  // zh-CN = zh-Hans, zh-TW = zh-Hant, en-US = en ...
  const baseLang = (l) => {
    const s = String(l || '').toLowerCase();
    if (/^zh-(hant|tw|hk|mo)/.test(s)) return 'zh-hant';
    if (/^zh/.test(s)) return 'zh-hans';
    if (s === 'he') return 'iw';
    return s.split('-')[0];
  };
  const sameLang = (a, b) => baseLang(a) === baseLang(b);

  const player = () => document.getElementById('movie_player');
  // CC on? Ask the player (the current track is {} when captions are off); the button is only a fallback,
  // because YouTube restyles its controls from time to time.
  const ccIsOn = (p) => {
    try {
      const tr = p.getOption && p.getOption('captions', 'track');
      if (tr && typeof tr === 'object') return !!tr.languageCode;
    } catch (e) { /* captions module not loaded yet */ }
    return !!p.querySelector('.ytp-subtitles-button[aria-pressed="true"]');
  };
  const translationLanguages = () => {
    const p = player();
    try {
      const list = p && p.getOption && p.getOption('captions', 'translationLanguages');
      if (Array.isArray(list) && list.length) return list.map((x) => ({ code: x.languageCode, name: x.languageName }));
    } catch (e) { /* fall through */ }
    try {
      const pr = p && p.getPlayerResponse && p.getPlayerResponse();
      const list = pr && pr.captions && pr.captions.playerCaptionsTracklistRenderer.translationLanguages;
      if (Array.isArray(list)) return list.map((x) => ({ code: x.languageCode, name: (x.languageName && (x.languageName.simpleText || (x.languageName.runs || []).map((r) => r.text).join(''))) || x.languageCode }));
    } catch (e) { /* none */ }
    return [];
  };
  // The language to ask YouTube for: the setting, or the closest one YouTube offers.
  const resolvedTarget = () => {
    const want = settings.target;
    const list = translationLanguages();
    if (!list.length || list.some((x) => x.code === want)) return want;
    const hit = list.find((x) => baseLang(x.code) === baseLang(want));
    return hit ? hit.code : want;
  };
  const wantsTranslation = () => settings.mode !== 'orig' && state.track && !sameLang(state.track.lang, resolvedTarget());

  const loadTranslation = () => {
    const track = state.track;
    if (!track || !wantsTranslation()) return;
    const target = resolvedTarget();
    if (state.trans && state.trans.lang === target) return;
    const u = new URL(track.url);
    u.searchParams.set('tlang', target);
    if (state.transError !== 'limited') state.transError = '';   // keep the note up while asking again
    cache.translation(u.href, track.headers || undefined).then((json) => {
      if (state.track !== track || resolvedTarget() !== target) return;
      state.trans = { json, lang: target };
      rebuild();
    }).catch((err) => {
      if (state.track !== track) return;
      state.transError = err && err.status === 429 ? 'limited' : 'failed';
      redraw(true);
      if (settings.backup) { loadBackup(track, target); return; }
      // YouTube refuses translations per IP for a while (429). Ask again later, a few times, while this video is open.
      const wait = RETRY_MS[track.retries = (track.retries || 0) + 1];
      if (state.transError === 'limited' && wait) setTimeout(() => { if (state.track === track && !state.trans) loadTranslation(); }, wait);
    });
  };
  // YouTube would not translate: translate the original with Google instead (see fallback.js).
  const loadBackup = (track, target) => {
    if (!fallback || track.backupFor === target) return;
    track.backupFor = target;
    const u = new URL(track.url);
    u.searchParams.set('tlang', target);
    cache.remember(cache.keyOf(u.href) + '|google', () => fallback.translation(track.json, track.lang, target)).then((json) => {
      if (state.track !== track || resolvedTarget() !== target || (state.trans && state.trans.lang === target)) return;
      state.trans = { json, lang: target, via: 'google' };
      state.transError = '';
      rebuild();
      if (openPanel === 'trans') renderPanel();
    }).catch(() => { track.backupFor = null; });
  };
  const RETRY_MS = [0, 20000, 60000, 180000, 600000];

  // ====================================================================
  // cues
  // ====================================================================

  const FONTS = [
    { id: '', label: () => t('defaultFont'), css: '"YouTube Noto", Roboto, Arial, "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif' },
    // the serif of Duet's own menus (Latin only; Chinese, Japanese and Korean fall back to the default sans)
    { id: 'duet', label: 'Old Standard', css: '"Duet Serif", Georgia, "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif' },
    { id: 'roboto', label: 'Roboto', css: 'Roboto, Arial, sans-serif' },
    { id: 'arial', label: 'Arial', css: 'Arial, Helvetica, sans-serif' },
    { id: 'segoe', label: 'Segoe UI', css: '"Segoe UI", system-ui, sans-serif' },
    { id: 'georgia', label: 'Georgia', css: 'Georgia, "Times New Roman", serif' },
    { id: 'yahei', label: '微软雅黑 / 苹方', css: '"Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif' },
    { id: 'jhenghei', label: '微軟正黑 / 蘋方', css: '"Microsoft JhengHei", "PingFang TC", "Noto Sans CJK TC", sans-serif' },
    { id: 'song', label: '宋体 / Songti', css: 'SimSun, "Songti SC", "Noto Serif CJK SC", serif' },
    { id: 'jp', label: 'Yu Gothic / Hiragino', css: '"Yu Gothic UI", "Yu Gothic", "Hiragino Sans", "Noto Sans CJK JP", sans-serif' },
    { id: 'kr', label: 'Malgun Gothic', css: '"Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans CJK KR", sans-serif' },
    { id: 'mono', label: 'Monospace', css: 'Consolas, "SF Mono", Menlo, monospace' },
    { id: 'custom', label: () => t('customFont'), css: '' },   // any font installed on this computer, by name
  ];
  const fontCss = (line) => {
    if (line.font === 'custom') return line.custom ? '"' + line.custom + '", ' + FONTS[0].css : FONTS[0].css;
    return (FONTS.find((f) => f.id === line.font && f.css) || FONTS[0]).css;
  };
  // Is a font with this name installed? Text drawn in it must differ in width from the generic fallbacks.
  const SAMPLE = 'mmmmmmmmmmwwwwwlli 0123 永和九年 あいアイ 한국어';
  const hasFont = (name) => {
    if (!name || !ctx2d) return false;
    return ['monospace', 'serif', 'sans-serif'].some((g) => {
      ctx2d.font = '32px ' + g;
      const base = ctx2d.measureText(SAMPLE).width;
      ctx2d.font = '32px "' + name + '", ' + g;
      return Math.abs(ctx2d.measureText(SAMPLE).width - base) > 0.5;
    });
  };
  // Font sizes grow with the player: 20 at the setting means about 19 px in a normal player and 25 px full screen.
  const scaleFor = (w) => clamp(0.474 + 0.00047 * w, 0.6, 1.25);
  const fontFor = (line, w) => {
    const px = Math.round(line.size * scaleFor(w) * 10) / 10;
    return { px, css: (line.outline ? '600 ' : '') + px + 'px ' + fontCss(line) };
  };

  const ctx2d = document.createElement('canvas').getContext('2d');
  const measureFor = (w) => {
    if (!ctx2d || !(w > 0)) return null;
    const mk = (line) => {
      const f = fontFor(line, w);
      const seen = new Map();
      return { px: f.px, fn: (k) => { const s = k.x.replace(/\s+/g, ' '); let v = seen.get(s); if (v === undefined) { ctx2d.font = f.css; v = ctx2d.measureText(s).width; seen.set(s, v); } return v; } };
    };
    const o = mk(settings.orig);
    const tt = mk(settings.trans);
    const maxPx = (w * 0.82 - 16) * 0.96;   // the line's padding, plus a little room (measured and laid-out widths differ slightly)
    return { o: o.fn, t: tt.fn, capO: Math.min(maxPx, o.px * split.LINE_EM * 0.97), capT: Math.min(maxPx, tt.px * split.LINE_EM * 0.97) };
  };

  const rebuild = () => {
    const track = state.track;
    if (!track) { state.cues = null; redraw(true); return; }
    const p = player();
    const trans = wantsTranslation() ? state.trans : null;
    let built = null;
    if (settings.smart) built = split.build(track.json, track.lang, trans && trans.json, trans && trans.lang, measureFor(p ? p.clientWidth : 0));
    state.cues = built
      ? { o: built.o, t: built.t, aligned: true }
      : { o: split.basic(track.json, track.lang), t: trans ? split.basic(trans.json, trans.lang) : null, aligned: false };
    redraw(true);
  };

  const cueAt = (list, time) => {
    if (!list || !list.length) return -1;
    let lo = 0;
    let hi = list.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (list[mid].end <= time) lo = mid + 1;
      else if (list[mid].start > time) hi = mid - 1;
      else return mid;
    }
    return -1;
  };

  // ====================================================================
  // drawing
  // ====================================================================

  let host = null;
  let root = null;
  const ui = {};
  let hovering = false;
  let dragging = false;
  let openPanel = '';     // '' | 'style' | 'trans' | 'help'
  let styleTab = 'orig';

  const ensurePageStyle = () => {
    if (document.getElementById('dual-subs-page-style')) return;
    const s = document.createElement('style');
    s.id = 'dual-subs-page-style';
    s.textContent = NS.pageCss;
    (document.head || document.documentElement).append(s);
  };

  // Stop clicks and keys inside our UI from reaching the player (pause, full screen, shortcuts).
  const shield = (el) => {
    for (const type of ['click', 'dblclick', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'contextmenu', 'wheel']) {
      el.addEventListener(type, (e) => { if (e.composedPath().some((n) => n.classList && (n.classList.contains('box') || n.classList.contains('panel')))) e.stopPropagation(); });
    }
    for (const type of ['keydown', 'keyup', 'keypress']) el.addEventListener(type, (e) => e.stopPropagation());
  };

  const build = (p) => {
    host = h('div', { id: 'dual-subs-host' });
    root = host.attachShadow({ mode: 'open' });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(NS.css);
    root.adoptedStyleSheets = [sheet];
    ui.layer = h('div', { class: 'layer', lang: i18n.ui });
    ui.gv = h('div', { class: 'guide v' });
    ui.gh = h('div', { class: 'guide h' });
    ui.flash = h('div', { class: 'flash' });

    // one small paper tab: the drag handle, then the three menus
    ui.handle = h('button', { class: 'tb handle', 'aria-label': t('drag') }, icon('dots', 14), h('span', { class: 'tip' }, t('drag')));
    const navBtn = (name, ic, label) => h('button', { class: 'tb', 'data-panel': name, 'aria-label': label, 'aria-expanded': 'false', onclick: () => togglePanel(name) }, icon(ic, 16), h('span', { class: 'tip' }, label));
    ui.nav = h('div', { class: 'nav' }, navBtn('trans', 'translate', t('translation')), navBtn('style', 'palette', t('style')), navBtn('help', 'bubble', t('help')));
    ui.bar = h('div', { class: 'bar' }, ui.handle, h('span', { class: 'rule' }), ui.nav);
    ui.o = h('span', { class: 'txt' });
    ui.t = h('span', { class: 'txt' });
    ui.lo = h('div', { class: 'line' }, ui.o);
    ui.lt = h('div', { class: 'line' }, ui.t);
    ui.box = h('div', { class: 'box settled', onmouseenter: () => { hovering = true; }, onmouseleave: () => { hovering = false; } }, ui.bar, ui.lo, ui.lt);
    // the subtitles and the toolbar slide; measure the panel's place again once they stop
    ui.box.addEventListener('transitionend', () => { if (openPanel && !dragging) placePanel(); placeFlash(); });
    ui.panel = h('div', { class: 'panel', hidden: true });
    ui.layer.append(ui.gv, ui.gh, ui.box, ui.panel, ui.flash);
    root.append(ui.layer);
    shield(root);
    setupDrag();
    p.append(host);
    new ResizeObserver(debounce(() => { rebuild(); if (openPanel) placePanel(); }, 250)).observe(p);
  };

  const applyLineStyle = (el, line, w) => {
    const f = fontFor(line, w);
    el.style.font = f.css;
    el.style.color = line.color;
    el.style.background = line.bg;
    el.style.textShadow = line.outline ? '0 0 2px #000, 0 0 2px #000, 0 0 3px #000, 0 1px 3px #000' : 'none';
  };

  // Two-line text gets the width of its longest line, so the background hugs the text.
  const fit = (el) => {
    el.style.width = '';
    if (!el.firstChild) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    let min = Infinity;
    let max = -Infinity;
    const tops = new Set();
    for (const q of range.getClientRects()) {
      if (q.width <= 0) continue;
      min = Math.min(min, q.left);
      max = Math.max(max, q.right);
      tops.add(Math.round(q.top));
    }
    if (tops.size > 1 && max > min) {
      const cs = getComputedStyle(el);
      el.style.width = Math.ceil(max - min + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)) + 1 + 'px';
    }
  };

  const place = (p) => {
    const W = p.clientWidth;
    const H = p.clientHeight;
    const bw = ui.box.offsetWidth;
    const bh = ui.box.offsetHeight;
    const left = clamp(settings.pos.x / 100 * W - bw / 2, 4, Math.max(4, W - bw - 4));
    let bottom = settings.pos.y / 100 * H;
    if (!dragging) {
      // keep clear of the control bar while it is showing
      const showing = !p.classList.contains('ytp-autohide') && !p.classList.contains('ytp-hide-controls');
      const bar = p.querySelector('.ytp-chrome-bottom');
      const need = showing && bar ? bar.offsetHeight + 8 : 0;
      if (bottom < need) bottom = need;
    }
    bottom = clamp(bottom, 2, Math.max(2, H - bh - 36));   // leave room above for the toolbar
    ui.box.style.left = Math.round(left) + 'px';
    ui.box.style.bottom = Math.round(bottom) + 'px';
  };

  const showLine = (lineEl, txtEl, text, note) => {
    if (!text) { lineEl.hidden = true; return; }
    lineEl.hidden = false;
    txtEl.classList.toggle('note', !!note);
    if (txtEl.textContent !== text) txtEl.textContent = text;
  };

  let layoutKey = '';
  // force: redraw even if the text did not change (settings, new cues)
  const redraw = (force) => {
    const p = player();
    if (!p) return;
    if (!host || !host.isConnected || host.parentElement !== p) { if (host) host.remove(); build(p); }
    ensurePageStyle();
    const ccOn = ccIsOn(p);
    const onWatch = location.pathname.startsWith('/watch');
    const track = state.track;
    const live = settings.enabled && onWatch && ccOn && track && track.vid === watchId();
    p.classList.toggle('dual-subs-on', !!live);
    ui.layer.hidden = !live || p.classList.contains('ad-showing');
    if (ui.layer.hidden) { if (openPanel) closePanel(); return; }

    const time = typeof p.getCurrentTime === 'function' ? p.getCurrentTime() : 0;
    const cues = state.cues;
    let oText = '';
    let tText = '';
    let note = false;
    if (cues) {
      const i = cueAt(cues.o, time);
      oText = i >= 0 ? cues.o[i].content : '';
      if (cues.t) {
        const j = cues.aligned ? i : cueAt(cues.t, time);
        tText = j >= 0 && cues.t[j] ? cues.t[j].content : '';
      }
    }
    if (settings.mode !== 'orig' && wantsTranslation() && !state.trans && state.transError && oText) {
      tText = t(state.transError);
      note = true;
    }
    if (settings.mode === 'orig') tText = '';
    if (settings.mode === 'trans' && (tText && !note)) oText = '';

    const key = oText + '\u0000' + tText;
    const W = p.clientWidth;
    const lk = W + 'x' + p.clientHeight + '|' + p.classList.contains('ytp-autohide') + '|' + JSON.stringify(settings.pos);
    if (!force && key === state.lastText && lk === layoutKey) return;
    if (!force && hovering && key !== state.lastText && state.lastText) return;   // pointing at the subtitles freezes them
    state.lastText = key;
    layoutKey = lk;

    ui.box.style.setProperty('--maxw', Math.round(W * 0.82) + 'px');
    applyLineStyle(ui.o, settings.orig, W);
    applyLineStyle(ui.t, settings.trans, W);
    if (note) { ui.t.style.fontSize = Math.max(11, fontFor(settings.trans, W).px * 0.7) + 'px'; }
    ui.lt.style.marginTop = settings.gap + 'px';
    showLine(ui.lo, ui.o, oText, false);
    showLine(ui.lt, ui.t, tText, note);
    if (!oText) ui.lt.style.marginTop = '0px';
    ui.box.style.visibility = oText || tText ? 'visible' : 'hidden';
    fit(ui.o);
    fit(ui.t);
    place(p);
    if (openPanel && !dragging) placePanel();   // the subtitles moved (e.g. the control bar showed): keep the panel clear of them
    placeFlash();
  };
  page.redraw = redraw;
  page.debug = () => ({ hovering, dragging, openPanel, lastText: state.lastText });
  page.settings = () => JSON.parse(JSON.stringify(settings));

  // ====================================================================
  // dragging, with snap lines
  // ====================================================================

  const setupDrag = () => {
    let start = null;
    ui.handle.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const p = player();
      if (!p) return;
      e.preventDefault();
      ui.handle.setPointerCapture(e.pointerId);
      dragging = true;
      ui.box.classList.add('moving');
      ui.box.classList.remove('settled');
      start = { x: e.clientX, y: e.clientY, left: ui.box.offsetLeft, bottom: p.clientHeight - ui.box.offsetTop - ui.box.offsetHeight };
    });
    ui.handle.addEventListener('pointermove', (e) => {
      if (!start) return;
      const p = player();
      const W = p.clientWidth;
      const H = p.clientHeight;
      const bw = ui.box.offsetWidth;
      const bh = ui.box.offsetHeight;
      let cx = clamp(start.left + (e.clientX - start.x), 0, Math.max(0, W - bw)) + bw / 2;
      let bottom = clamp(start.bottom - (e.clientY - start.y), 0, Math.max(0, H - bh - 36));
      let gx = null;
      let gy = null;
      if (!e.altKey) {
        const xs = [0.25, 0.5, 0.75].map((q) => W * q).filter((c) => c - bw / 2 >= 0 && c + bw / 2 <= W);
        const ys = [0.05, 0.1, 0.15].map((q) => [H * q, H * q]);
        ys.push([(H - bh) / 2, H / 2]);
        for (const q of [0.05, 0.1]) ys.push([H * (1 - q) - bh, H * (1 - q)]);   // top edge near the top
        const tx = clamp(W * 0.01, 5, 12);
        const ty = clamp(H * 0.015, 4, 10);
        const nx = xs.reduce((best, c) => (Math.abs(c - cx) <= tx && (best === null || Math.abs(c - cx) < Math.abs(best - cx)) ? c : best), null);
        const ny = ys.filter((y) => y[0] >= 0 && y[0] <= H - bh).reduce((best, y) => (Math.abs(y[0] - bottom) <= ty && (!best || Math.abs(y[0] - bottom) < Math.abs(best[0] - bottom)) ? y : best), null);
        if (nx !== null) { cx = nx; gx = nx; }
        if (ny) { bottom = ny[0]; gy = ny[1]; }
      }
      ui.gv.style.display = gx === null ? 'none' : 'block';
      if (gx !== null) ui.gv.style.left = Math.round(gx) + 'px';
      ui.gh.style.display = gy === null ? 'none' : 'block';
      if (gy !== null) ui.gh.style.bottom = Math.round(gy) + 'px';
      settings.pos = { x: cx / W * 100, y: bottom / H * 100 };
      place(p);
      if (openPanel) placePanel();
    });
    const end = () => {
      if (!start) return;
      start = null;
      dragging = false;
      ui.box.classList.remove('moving');
      ui.box.classList.add('settled');
      ui.gv.style.display = 'none';
      ui.gh.style.display = 'none';
      save();
      redraw(true);
    };
    ui.handle.addEventListener('pointerup', end);
    ui.handle.addEventListener('pointercancel', end);
  };

  // ====================================================================
  // menu panels
  // ====================================================================

  const syncOpen = () => {
    ui.box.classList.toggle('open', !!openPanel);
    for (const b of ui.nav.querySelectorAll('button')) {
      b.classList.toggle('on', b.dataset.panel === openPanel);
      b.setAttribute('aria-expanded', b.dataset.panel === openPanel ? 'true' : 'false');
    }
  };
  const closePanel = () => { openPanel = ''; ui.panel.hidden = true; ui.panel.replaceChildren(); syncOpen(); };
  const togglePanel = (name) => { if (openPanel === name) closePanel(); else { openPanel = name; renderPanel(); } };

  // Panels open above the subtitles, or below them when there is no room above.
  const placePanel = () => {
    const p = player();
    if (!p || ui.panel.hidden) return;
    const W = p.clientWidth;
    const H = p.clientHeight;
    const pw = ui.panel.offsetWidth;
    const ph = ui.panel.offsetHeight;
    if (openPanel === 'help') {
      // top right, and above the subtitles when there is room for a useful height
      const boxTop = ui.box.getBoundingClientRect().top - p.getBoundingClientRect().top;
      ui.panel.style.maxHeight = (boxTop - 24 >= 220 ? boxTop - 24 : Math.max(160, H - 24)) + 'px';
      ui.panel.style.left = Math.max(8, W - pw - 12) + 'px';
      ui.panel.style.top = '12px';
      return;
    }
    // Never cover the toolbar or the subtitles: open above them, or below them, whichever has room.
    // If neither has room for the whole panel, use the bigger space and let the panel scroll.
    const pr = p.getBoundingClientRect();
    const br = ui.bar.getBoundingClientRect();
    const boxR = ui.box.getBoundingClientRect();
    ui.panel.style.maxHeight = '';
    const natural = ui.panel.scrollHeight + 2;
    const above = br.top - pr.top - 8 - 6;
    const below = H - (boxR.bottom - pr.top) - 8 - 6;
    let top;
    if (natural <= above) top = br.top - pr.top - 6 - natural;
    else if (natural <= below) top = boxR.bottom - pr.top + 6;
    else if (above >= below) { ui.panel.style.maxHeight = Math.max(120, above) + 'px'; top = 8; }
    else { ui.panel.style.maxHeight = Math.max(120, below) + 'px'; top = boxR.bottom - pr.top + 6; }
    ui.panel.style.left = Math.round(clamp(br.left - pr.left, 8, Math.max(8, W - pw - 8))) + 'px';
    ui.panel.style.top = Math.round(top) + 'px';
  };

  // ---- controls: one family, white glass parts on the frosted panel ----
  const sw = (value, current, onpick) => h('button', {
    class: 'sw' + (value === current ? ' on' : ''), style: '--c:' + value, 'aria-label': value, 'aria-pressed': value === current ? 'true' : 'false',
    onclick: () => onpick(value),
  });
  // A slider. --p is how far along the thumb is (the filled part of the track); --thumb, if given, colours its centre.
  const slider = ({ min, max, step, value, label, cls, fmt, thumb, onlive }) => {
    const out = h('output', { class: 'val' }, fmt(value));
    const input = h('input', { type: 'range', class: 'slide' + (cls ? ' ' + cls : ''), min: String(min), max: String(max), step: String(step), value: String(value), 'aria-label': label });
    const paint = () => {
      const v = Number(input.value);
      input.style.setProperty('--p', ((v - min) / (max - min) * 100).toFixed(1) + '%');
      if (thumb) input.style.setProperty('--thumb', thumb(v));
    };
    paint();
    input.addEventListener('input', () => { paint(); out.textContent = fmt(Number(input.value)); onlive(Number(input.value)); });
    return { input, out };
  };
  // While a slider moves: change the subtitles and the proof at once, but leave the panel (and the thumb under the pointer) alone.
  let recutFrame = 0;
  const tweak = (fn, recut) => {
    fn(settings);
    settings = okSettings(settings);
    save();
    if (recut && state.track && !recutFrame) recutFrame = requestAnimationFrame(() => { recutFrame = 0; rebuild(); redraw(true); });
    redraw(true);
    const old = ui.panel.querySelector('.stage');
    if (old) old.replaceWith(stage());
  };
  const toggle = (on, onflip, label) => h('button', { class: 'switch' + (on ? ' on' : ''), role: 'switch', 'aria-checked': on ? 'true' : 'false', 'aria-label': label || null, onclick: onflip });
  const row = (label, control) => h('div', { class: 'row' }, h('span', { class: 'label' }, label), control);
  // a switch with its explanation underneath
  const option = (label, hint, on, onflip, hintClass) => h('div', { class: 'opt' },
    h('div', { class: 'row' }, h('span', { class: 'label' }, label), toggle(on, onflip, label)), h('p', { class: 'hint' + (hintClass ? ' ' + hintClass : '') }, hint));

  const TEXT_COLORS = ['#ffffff', '#f8c048', '#ffe9a8', '#7fd6d3', '#a6e3a1', '#d6a8d6', '#ff9a8b', '#cfcfcf'];
  // The background is a dark bar of some opacity: 0 is none, 100 is solid.
  const bgAlpha = (bg) => {
    if (!bg || bg === 'transparent') return 0;
    const m = /rgba?\(([^)]+)\)/.exec(bg);
    const parts = m ? m[1].split(',').map((x) => parseFloat(x)) : [];
    return parts.length > 3 && Number.isFinite(parts[3]) ? parts[3] : 1;
  };
  const bgOf = (pct) => (pct <= 0 ? 'transparent' : 'rgba(8,8,8,' + Math.round(pct) / 100 + ')');

  // The proof: both lines as they look on the video. Each is a button; the one being set is lit, with its colour tag.
  const stage = () => {
    const W = (player() || {}).clientWidth || 0;
    const short = (x) => (x.length > 34 ? x.slice(0, 32).trimEnd() + '…' : x);
    const voiceRow = (v, tag) => {
      const line = settings[v];
      const live = ((v === 'orig' ? ui.o : ui.t) || {}).textContent || '';
      const sample = h('span', { class: 'sample' }, short(live || (v === 'orig' ? 'The original line' : t('translated'))));
      applyLineStyle(sample, line, W);
      sample.style.fontSize = Math.min(fontFor(line, W).px, 16) + 'px';
      return h('button', { class: 'vrow' + (v === styleTab ? ' on' : ''), 'data-voice': v, 'aria-pressed': v === styleTab ? 'true' : 'false',
        onclick: () => { if (styleTab !== v) { styleTab = v; renderPanel(); } } }, h('span', { class: 'tag' }, tag), sample);
    };
    const o = voiceRow('orig', t('original'));
    const tr = voiceRow('trans', t('translated'));
    o.style.gridRow = '1';
    tr.style.gridRow = '2';
    tr.style.marginTop = Math.min(settings.gap, 8) + 'px';
    // reset belongs to the line being set, so it sits at that line's end
    const reset = h('button', { class: 'reset', style: 'grid-row:' + (styleTab === 'orig' ? 1 : 2) + (styleTab === 'trans' ? ';margin-top:' + Math.min(settings.gap, 8) + 'px' : ''),
      onclick: () => change((s) => { s[styleTab] = { ...LINE }; s.gap = DEFAULTS.gap; }) }, t('reset'));
    return h('div', { class: 'stage' }, o, tr, reset);
  };

  // "Custom…": the selected row itself becomes a field for the name of a font on this computer;
  // it applies on Enter or when the field loses focus, and a line underneath says whether the font was found.
  let focusCustom = false;
  const customFontRow = (line, set) => {
    const note = h('p', { class: 'fontnote' });
    const check = (name) => {
      const n = cleanFontName(name);
      note.textContent = !n ? t('customFontHint') : hasFont(n) ? t('fontFound') : t('fontMissing');
      note.className = 'fontnote' + (n && !hasFont(n) ? ' miss' : n ? ' found' : '');
    };
    const input = h('input', { class: 'fontname', type: 'text', value: line.custom, placeholder: t('customFontPh'), 'aria-label': t('customFont'), spellcheck: 'false', autocomplete: 'off' });
    if (line.custom) input.style.fontFamily = '"' + line.custom + '", var(--sans)';
    const apply = () => { const n = cleanFontName(input.value); if (n !== line.custom) set((l) => { l.custom = n; }); };
    input.addEventListener('input', () => check(input.value));
    input.addEventListener('change', apply);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); apply(); input.blur(); } });
    check(line.custom);
    if (focusCustom) { focusCustom = false; setTimeout(() => input.focus(), 0); }
    return [h('div', { class: 'face cur more editing', 'data-font': 'custom' }, input), note];
  };

  // Every font set in itself, like a type specimen. "Custom…" sits last and opens its name field in place.
  const fontList = (line, set) => {
    const prev = ui.panel.querySelector('.faces');
    const keep = prev && prev.dataset.voice === styleTab ? prev.scrollTop : null;
    const list = h('div', { class: 'faces', 'data-voice': styleTab });
    for (const f of FONTS) {
      const cur = f.id === line.font;
      const custom = f.id === 'custom';
      if (custom && cur) { list.append(...customFontRow(line, set)); continue; }
      const label = typeof f.label === 'function' ? f.label() : f.label;
      const b = h('button', { class: 'face' + (cur ? ' cur' : '') + (custom ? ' more' : ''), 'data-font': f.id, 'aria-pressed': cur ? 'true' : 'false',
        onclick: () => {
          if (custom) focusCustom = true;
          if (!cur) set((l) => { l.font = f.id; });
        } }, label);
      if (!custom) b.style.fontFamily = f.css;
      list.append(b);
    }
    setTimeout(() => {
      if (keep !== null) { list.scrollTop = keep; if (line.font !== 'custom') return; }
      const c = line.font === 'custom' ? list.querySelector('.editing') : list.querySelector('.cur');
      if (!c) return;
      const top = c.offsetTop;
      const need = line.font === 'custom' ? c.offsetHeight + 24 : c.offsetHeight;   // the field and the line under it
      if (top < list.scrollTop || top + need > list.scrollTop + list.clientHeight) list.scrollTop = Math.max(0, top - (list.clientHeight - need) / 2);
    }, 0);
    return list;
  };

  const stylePanel = () => {
    const line = settings[styleTab];
    const set = (fn) => change((s) => fn(s[styleTab]));
    const size = slider({ min: 10, max: 60, step: 1, value: line.size, label: t('size'), fmt: String, onlive: (v) => tweak((s) => { s[styleTab].size = v; }, true) });
    const bg = slider({ min: 0, max: 100, step: 5, value: Math.round(bgAlpha(line.bg) * 20) * 5, label: t('background'), cls: 'ramp', fmt: (v) => v + '%',
      thumb: (v) => bgOf(v), onlive: (v) => tweak((s) => { s[styleTab].bg = bgOf(v); }) });
    const gap = slider({ min: 0, max: 30, step: 1, value: settings.gap, label: t('gap'), fmt: String, onlive: (v) => tweak((s) => { s.gap = v; }) });
    // one inspector row: label | control | value, the columns shared by all rows
    const irow = (label, control, out, cls) => h('div', { class: 'irow' + (cls ? ' ' + cls : '') }, h('span', { class: 'label' }, label), control, out || null);
    return [
      stage(),
      h('div', { class: 'cols' },
        h('div', { class: 'col' }, h('div', { class: 'well fonts', role: 'group', 'aria-label': t('font') }, fontList(line, set))),
        h('div', { class: 'col' },
          h('div', { class: 'well insp' },
            irow(t('size'), h('div', { class: 'track' }, h('span', { class: 'a s', 'aria-hidden': 'true' }, 'A'), size.input, h('span', { class: 'a l', 'aria-hidden': 'true' }, 'A')), size.out),
            irow(t('color'), h('div', { class: 'swatches' }, TEXT_COLORS.map((c) => sw(c, line.color, (v) => set((l) => { l.color = v; })))), null, 'wide'),
            irow(t('background'), bg.input, bg.out),
            irow(t('outline'), h('div', { class: 'end' }, toggle(line.outline, () => set((l) => { l.outline = !l.outline; }), t('outline'))), null, 'wide'),
            irow(t('gap'), gap.input, gap.out, 'shared')))),
    ];
  };

  // The two lines as two bars: teal for the original, red for the translation; a faint bar when hidden.
  const modeGlyph = (m) => {
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 30 16');
    svg.setAttribute('width', '30');
    svg.setAttribute('height', '16');
    svg.setAttribute('class', 'glyph');
    svg.setAttribute('aria-hidden', 'true');
    const bar = (y, w, cls) => { const r = document.createElementNS(SVG, 'rect'); for (const [k, v] of Object.entries({ x: (30 - w) / 2, y, width: w, height: 5, rx: 2.5, class: cls })) r.setAttribute(k, v); svg.append(r); };
    bar(1.5, 26, m === 'trans' ? 'off' : 'o');
    bar(9.5, 19, m === 'orig' ? 'off' : 't');
    return svg;
  };
  const keycaps = () => h('div', { class: 'keys' },
    [['A', t('prev')], ['S', t('replay')], ['D', t('next')]].map(([k, label]) => h('span', null, h('kbd', null, k), label)));

  let langQuery = '';
  const transPanel = () => {
    const list = translationLanguages();
    const target = resolvedTarget();
    const q = langQuery.trim().toLowerCase();
    const shown = list.filter((x) => !q || x.name.toLowerCase().includes(q) || x.code.toLowerCase().startsWith(q));
    const langs = h('div', { class: 'langs' },
      list.length ? shown.map((x) => h('button', { class: 'lang' + (x.code === target ? ' cur' : ''), 'data-code': x.code, 'aria-pressed': x.code === target ? 'true' : 'false', onclick: () => change((s) => { s.target = x.code; }) },
        x.name)) : h('div', { class: 'empty' }, t('noLanguages')));
    const search = h('input', { class: 'search', type: 'text', placeholder: t('search'), 'aria-label': t('search'), value: langQuery, spellcheck: 'false' });
    search.addEventListener('input', () => {
      langQuery = search.value;
      const fresh = transPanel()[0].querySelector('.langs');
      ui.panel.querySelector('.langs').replaceWith(fresh);
    });
    const mode = (m, label) => h('button', { class: settings.mode === m ? 'on' : '', 'data-mode': m, 'aria-pressed': settings.mode === m ? 'true' : 'false', onclick: () => change((s) => { s.mode = m; }) }, modeGlyph(m), label);
    // Two columns (language list | the rest), so the panel stays short enough for a normal-size player.
    const nodes = [h('div', { class: 'cols' },
      h('div', { class: 'col' }, h('h3', { class: 'ttl' }, t('translateTo')), h('div', { class: 'find' }, icon('search', 14), search), langs),
      h('div', { class: 'col' },
        h('h3', { class: 'ttl' }, t('mode')),
        h('div', { class: 'seg' }, mode('both', t('modeBoth')), mode('trans', t('modeTrans')), mode('orig', t('modeOrig'))),
        h('div', { class: 'well' },
          option(t('smart'), t('smartHint'), settings.smart, () => change((s) => { s.smart = !s.smart; })),
          state.trans && state.trans.via === 'google'
            ? option(t('backup'), t('viaGoogle'), settings.backup, () => change((s) => { s.backup = !s.backup; }), 'via')
            : option(t('backup'), t('backupHint'), settings.backup, () => change((s) => { s.backup = !s.backup; }))))),
      h('div', { class: 'tail' },
        h('button', { class: 'btn', 'data-action': 'export', onclick: () => exportSrt() }, icon('download', 15), t('exportSrt')),
        keycaps())];
    // scroll the current language into view once drawn
    setTimeout(() => { const cur = langs.querySelector('.cur'); if (cur) cur.scrollIntoView({ block: 'nearest' }); }, 0);
    return nodes;
  };

  const helpPanel = () => {
    const body = h('div', { class: 'body' });
    for (const sec of i18n.help()) {
      body.append(h('h5', null, sec.h));
      for (const para of sec.p || []) body.append(h('p', null, para));
      if (sec.li) {
        body.append(h('ul', null, sec.li.map((x) => {
          const k = /^([ASD])\s*[:：]\s*(.+)$/.exec(x);   // "A: previous sentence" gets a keycap
          return k ? h('li', { class: 'key' }, h('kbd', null, k[1]), k[2]) : h('li', null, x);
        })));
      }
    }
    return [h('div', { class: 'head' }, h('h3', { class: 'ttl' }, t('help')), h('button', { class: 'x', 'aria-label': 'close', onclick: closePanel }, icon('close', 15))), body];
  };

  const renderPanel = () => {
    if (!openPanel) return;
    const p = player();
    ui.panel.className = 'panel' + (openPanel === 'help' ? ' sheet' : ' wide');
    ui.panel.dataset.kind = openPanel;
    if (openPanel === 'style') ui.panel.dataset.voice = styleTab; else delete ui.panel.dataset.voice;
    // keep the caret in the font-name field if the panel is redrawn while it is being typed in
    const typing = root && root.activeElement && root.activeElement.classList.contains('fontname') ? root.activeElement.selectionStart : null;
    ui.panel.replaceChildren(...(openPanel === 'style' ? stylePanel() : openPanel === 'trans' ? transPanel() : helpPanel()));
    ui.panel.hidden = false;
    ui.panel.style.maxHeight = '';
    if (typing !== null) { const f = ui.panel.querySelector('.fontname'); if (f) { f.focus(); f.setSelectionRange(typing, typing); } }
    syncOpen();
    placePanel();
  };

  // close menus when clicking anywhere else
  document.addEventListener('pointerdown', (e) => {
    if (!host || !openPanel) return;
    if (e.composedPath().includes(host)) return;
    closePanel();
  }, true);

  // ====================================================================
  // A / S / D: previous, replay, next sentence
  // ====================================================================

  // just above the subtitles, where the eyes already are (below them if they sit at the top). Placed again
  // whenever the subtitles move or grow, so a longer sentence after the jump never ends up under it.
  function placeFlash() {   // a declaration, so redraw() can call it before this part of the file has run
    if (!ui.flash || !ui.flash.classList.contains('show')) return;
    const fh = ui.flash.offsetHeight || 38;
    const above = ui.box.offsetTop - fh - 12;
    ui.flash.style.left = Math.round(ui.box.offsetLeft + ui.box.offsetWidth / 2) + 'px';
    ui.flash.style.top = Math.round(above >= 8 ? above : ui.box.offsetTop + ui.box.offsetHeight + 12) + 'px';
  }
  const flash = (dir) => {
    if (!ui.flash) return;
    const [k, label] = dir < 0 ? ['A', t('prev')] : dir > 0 ? ['D', t('next')] : ['S', t('replay')];
    ui.flash.replaceChildren(h('span', { class: 'cap' }, k), h('span', null, label));
    ui.flash.classList.add('show');
    placeFlash();
    clearTimeout(flash.timer);
    flash.timer = setTimeout(() => ui.flash.classList.remove('show'), 900);
  };
  const jump = (dir) => {
    const p = player();
    const cues = state.cues;
    const list = cues && (settings.mode === 'trans' && cues.t && !cues.aligned ? cues.t : cues.o);
    if (!p || !list || !list.length || typeof p.seekTo !== 'function') return false;
    const now = p.getCurrentTime();
    let i = -1;
    for (let k = 0; k < list.length && list[k].start <= now + 0.15; k++) i = k;   // the sentence being spoken (or the last one)
    if (dir > 0 && i >= list.length - 1) return false;
    const target = clamp(i + dir, 0, list.length - 1);
    p.seekTo(list[target].start + 0.01, true);
    if (typeof p.playVideo === 'function') p.playVideo();
    return true;
  };
  document.addEventListener('keydown', (e) => {
    try {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.isComposing) return;
      const dir = e.code === 'KeyA' ? -1 : e.code === 'KeyS' ? 0 : e.code === 'KeyD' ? 1 : null;
      if (dir === null || !location.pathname.startsWith('/watch') || !settings.enabled) return;
      const el = e.composedPath()[0];
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName || ''))) return;   // typing
      const p = player();
      if (!p || !p.classList.contains('dual-subs-on') || p.classList.contains('ad-showing')) return;
      if (jump(dir)) { e.preventDefault(); e.stopPropagation(); flash(dir); }
    } catch (err) { /* ignore */ }
  }, true);

  // ====================================================================
  // export .srt
  // ====================================================================

  const pad = (n, w) => String(n).padStart(w || 2, '0');
  const srtTime = (sec) => {
    const ms = Math.max(0, Math.round(sec * 1000));
    return pad(Math.floor(ms / 3600000)) + ':' + pad(Math.floor(ms / 60000) % 60) + ':' + pad(Math.floor(ms / 1000) % 60) + ',' + pad(ms % 1000, 3);
  };
  // Each original cue, with the translation spoken in the same stretch of time underneath.
  const buildSrt = (cues) => {
    if (!cues) return '';
    const o = (cues.o || []).filter((c) => c && c.content);
    const tr = cues.t || [];
    const out = [];
    if (cues.aligned) {
      cues.o.forEach((c, i) => {
        const lines = [c.content, tr[i] && tr[i].content].filter(Boolean);
        if (lines.length) out.push(String(out.length / 1 + 1), srtTime(c.start) + ' --> ' + srtTime(c.end), ...lines, '');
      });
    } else {
      let j = 0;
      const tt = tr.filter((c) => c && c.content);
      o.forEach((c, i) => {
        const until = i + 1 < o.length ? o[i + 1].start : Infinity;
        const parts = [];
        while (j < tt.length && (tt[j].start + tt[j].end) / 2 < until) { parts.push(tt[j].content); j++; }
        out.push(String(i + 1), srtTime(c.start) + ' --> ' + srtTime(c.end), c.content, ...(parts.length ? [parts.join(' ')] : []), '');
      });
    }
    // renumber (the aligned branch above counts lines, not cues)
    let n = 0;
    return out.map((line, i) => (i === 0 || out[i - 1] === '') && /^\d+$/.test(line) ? String(++n) : line).join('\r\n');
  };
  const exportName = () => {
    const title = (document.title || 'subtitles').replace(/^\(\d+\)\s*/, '').replace(/\s*-\s*YouTube\s*$/, '').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'subtitles';
    const langs = [state.track && state.track.lang, state.cues && state.cues.t && state.trans && state.trans.lang].filter(Boolean).join('-');
    return title + (langs ? '.' + langs : '') + '.srt';
  };
  const exportSrt = () => {
    const text = buildSrt(state.cues);
    if (!text) return false;
    const a = h('a', { href: URL.createObjectURL(new Blob(['﻿' + text], { type: 'application/x-subrip;charset=utf-8' })), download: exportName(), style: 'display:none' });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    return true;
  };
  page.buildSrt = buildSrt;
  page.exportName = exportName;

  // ====================================================================
  // reacting to settings, navigation, time
  // ====================================================================

  function onSettings() {
    // the bundled serif loads on first use; cut the sentences again once its real widths are known
    if ((settings.orig.font === 'duet' || settings.trans.font === 'duet') && document.fonts && document.fonts.load) {
      Promise.all([document.fonts.load('400 20px "Duet Serif"'), document.fonts.load('700 20px "Duet Serif"')]).then((f) => { if (f.some((x) => x.length) && state.track) rebuild(); }).catch(() => {});
    }
    if (state.track) {
      if (state.trans && state.trans.lang !== resolvedTarget()) state.trans = null;
      if (state.trans && state.trans.via === 'google' && !settings.backup) { state.trans = null; state.track.backupFor = null; }
      loadTranslation();
      rebuild();
    }
    if (openPanel && openPanel !== 'help') renderPanel();
    redraw(true);
  }

  document.addEventListener('yt-navigate-start', () => {
    state.track = null; state.trans = null; state.cues = null; state.transError = '';
    if (host && openPanel) closePanel();
    redraw(true);
  });

  // If CC is on but we missed the captions request (rare), ask the player to load them again.
  let reloadAsked = '';
  const nudge = () => {
    const p = player();
    if (!p || !location.pathname.startsWith('/watch') || !settings.enabled) return;
    const ccOn = ccIsOn(p);
    const vid = watchId();
    if (ccOn && (!state.track || state.track.vid !== vid) && reloadAsked !== vid && typeof p.setOption === 'function' && typeof p.getCurrentTime === 'function' && p.getCurrentTime() > 3) {
      reloadAsked = vid;
      try { p.setOption('captions', 'reload', true); } catch (e) { /* ignore */ }
    }
  };

  let lastTick = 0;
  let lastNudge = 0;
  const loop = (now) => {
    requestAnimationFrame(loop);
    if (now - lastTick < 80) return;
    lastTick = now;
    try { redraw(false); } catch (e) { /* keep going */ }
    if (now - lastNudge > 2000) { lastNudge = now; nudge(); }
  };
  requestAnimationFrame(loop);

  document.dispatchEvent(new CustomEvent('dualsubs:hello'));
})();
