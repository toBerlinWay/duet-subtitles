// Download the project page's fonts into docs/assets/fonts so visitors never load anything from Google.
//   latin: Old Standard TT (regular, italic, bold), the Latin subset
//   cjk:   Noto Serif SC / TC / JP / KR, cut down to the characters the page actually uses in those languages
//          (headings and the score lines), read from docs/assets/i18n.js and docs/assets/score-data.js
// Usage: node fetch-fonts.js [latin] [cjk]      (default: both)
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', '..');
const dir = path.join(root, 'docs', 'assets', 'fonts');
const parts = process.argv.slice(2);
const want = (p) => !parts.length || parts.includes(p);
// Google Fonts serves woff2 to a current browser
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';

const css = async (query) => {
  const r = await fetch('https://fonts.googleapis.com/css2?' + query, { headers: { 'user-agent': UA } });
  if (!r.ok) throw new Error(r.status + ' ' + query);
  return r.text();
};
const save = async (url, name) => {
  const r = await fetch(url, { headers: { 'user-agent': UA } });
  if (!r.ok) throw new Error(r.status + ' ' + url);
  const buf = Buffer.from(await r.arrayBuffer());
  fs.writeFileSync(path.join(dir, name), buf);
  console.log('saved', name, Math.round(buf.length / 1024) + ' KB');
};
// the woff2 url of the block that follows "/* <subset> */" (or the only block)
const pick = (text, subset) => {
  const blocks = text.split('/* ').slice(1);
  const b = subset ? blocks.find((x) => x.startsWith(subset + ' */')) : null;
  // subset requests (text=...) get a url without the .woff2 extension, so match on the format() that follows
  const m = (b || text).match(/url\((https:[^)]+)\)\s*format\(['"]woff2['"]\)/);
  if (!m) throw new Error('no woff2 for ' + subset);
  return m[1];
};

(async () => {
  fs.mkdirSync(dir, { recursive: true });
  if (want('latin')) {
    for (const [q, name] of [
      ['family=Old+Standard+TT:wght@400', 'old-standard-400.woff2'],
      ['family=Old+Standard+TT:ital,wght@1,400', 'old-standard-400-italic.woff2'],
      ['family=Old+Standard+TT:wght@700', 'old-standard-700.woff2'],
    ]) await save(pick(await css(q + '&display=swap'), 'latin'), name);
  }
  if (want('cjk')) {
    global.window = {};
    require(path.join(root, 'docs', 'assets', 'i18n.js'));
    require(path.join(root, 'docs', 'assets', 'score-data.js'));
    const I = window.DUET_I18N;
    const S = window.DUET_SCORE.langs;
    // text set in the serif: headings, captions, the score and comparison lines, and the part names
    const HEAD = ['heroTitle', 'cmpTitle', 'f1t', 'f2t', 'f3t', 'f4t', 'privTitle', 'startTitle', 'scoreHint', 'scoreCredit', 'cmpBefore', 'cmpAfter'];
    const FONTS = { 'zh-CN': 'Noto+Serif+SC', 'zh-TW': 'Noto+Serif+TC', ja: 'Noto+Serif+JP', ko: 'Noto+Serif+KR' };
    const D = window.DUET_DEMO;
    const PARTS = { 'zh-CN': '简体中文简', 'zh-TW': '繁體中文繁', ja: '日本語日', ko: '한국어한' };
    const demo = (l) => (D[l] ? D[l].b1 + D[l].b2 + D[l].a : '');
    // the English page shows Japanese lines in its score and comparison
    const textFor = (lang) => {
      let t = HEAD.map((k) => (I[lang][k] || '').replace(/<[^>]+>/g, '')).join('') + S[lang].cues.map((c) => c.t).join('') + demo(lang) + PARTS[lang];
      if (lang === 'ja') t += S.en.cues.map((c) => c.t).join('') + demo('en');
      return [...new Set([...t])].filter((ch) => ch.codePointAt(0) > 0x2000).join('');
    };
    for (const [lang, fam] of Object.entries(FONTS)) {
      const text = textFor(lang);
      for (const w of [400, 600]) {
        const url = pick(await css(`family=${fam}:wght@${w}&text=${encodeURIComponent(text)}`));
        await save(url, `noto-serif-${lang.toLowerCase()}-${w}.woff2`);
      }
      console.log(lang, text.length, 'characters');
    }
  }
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
