/*
 * Backup translation. YouTube refuses translated captions (429) when one IP asks too often, and a shared
 * proxy or VPN exit is one IP for many people. When that happens, and the user has not turned this off,
 * Duet joins the original captions into whole sentences and asks Google Translate for them instead.
 *
 * The result has the same shape as YouTube's json3 (one event per sentence, timed from the original),
 * so split.build() lines it up exactly as it does YouTube's own translation.
 * Only the caption text and the two language codes are sent; no cookies, no video id.
 */
(() => {
  'use strict';
  const NS = (globalThis.__dualSubs = globalThis.__dualSubs || {});

  const END = /[.!?。．！？…]["'”’）)\]»」』】》〉]*$/;
  const GAP_MS = 2000;      // a pause this long between caption lines ends a sentence even without punctuation
  const PAUSE_MS = 1200;    // between two words, a shorter pause will do once the run is long enough
  const MAX_UNITS = 240;    // and a run this wide always ends (captions with no punctuation at all)
  const CHUNK_CHARS = 4000; // Google takes about 5000 characters per request
  const WIDE = /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60]/;
  const units = (str) => { let n = 0; for (const ch of str) n += WIDE.test(ch) ? 2 : 1; return n; };
  const NOSPACE = /[\u2e80-\ua4cf\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60]/;   // Chinese and Japanese (Korean keeps its spaces)
  const tidy = (str) => str.replace(/\s+/g, ' ').replace(new RegExp('(' + NOSPACE.source + ') (?=' + NOSPACE.source + ')', 'g'), '$1').trim();

  // json3 events -> [{ start, end, text }], one per sentence
  const sentences = (json) => {
    const out = [];
    let cur = null;
    let prevEnd = -Infinity;
    const close = () => { if (cur) out.push(cur); cur = null; };
    for (const e of (json && json.events) || []) {
      if (!e || !e.segs || e.tStartMs === undefined || e.aAppend) continue;
      if (cur && e.tStartMs - prevEnd > GAP_MS) close();
      if (cur) cur.text += ' ';   // a new caption line: keep the words apart
      for (const s of e.segs) {
        const x = String((s && s.utf8) || '').replace(/\n/g, ' ');
        if (!x.trim()) { if (cur) cur.text += ' '; continue; }
        const t = e.tStartMs + (Number(s.tOffsetMs) || 0);
        if (cur && t - cur.last > PAUSE_MS && units(cur.text) > 30) close();
        if (!cur) cur = { start: t, last: t, text: '' };
        cur.text += x;
        cur.last = t;
        if (END.test(x.trim()) || units(cur.text) > MAX_UNITS) close();
      }
      prevEnd = Math.max(prevEnd, e.tStartMs + (e.dDurationMs || 0));
    }
    close();
    return out
      .map((c, i) => {
        const next = out[i + 1];
        const end = next && next.start > c.last ? Math.min(next.start, c.last + 4000) : c.last + 2000;
        return { start: c.start, end, text: tidy(c.text) };
      })
      .filter((c) => c.text);
  };

  // YouTube language codes -> Google's
  const code = (l) => {
    const s = String(l || '');
    if (/^zh-(hant|tw|hk|mo)/i.test(s)) return 'zh-TW';
    if (/^zh/i.test(s)) return 'zh-CN';
    if (s === 'fil') return 'tl';
    return s || 'auto';
  };

  // One request per chunk of lines; the answer keeps the line breaks, so line i is the translation of text i.
  // If the count does not come back the same, the chunk is asked again in halves.
  const ask = async (texts, from, to) => {
    const doFetch = NS.rawFetch || fetch;
    const res = await doFetch('https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=' + encodeURIComponent(from) + '&tl=' + encodeURIComponent(to), {
      method: 'POST', body: new URLSearchParams({ q: texts.join('\n') }), credentials: 'omit', referrerPolicy: 'no-referrer',
    });
    if (!res.ok) throw res;
    const data = await res.json();
    const lines = ((data && data[0]) || []).map((x) => (x && typeof x[0] === 'string' ? x[0] : '')).join('').split('\n').map((x) => x.trim());
    while (lines.length > texts.length && !lines[lines.length - 1]) lines.pop();
    if (lines.length === texts.length) return lines;
    if (texts.length === 1) return [lines.join(' ')];
    const half = Math.ceil(texts.length / 2);
    return [...(await ask(texts.slice(0, half), from, to)), ...(await ask(texts.slice(half), from, to))];
  };
  const translate = async (texts, from, to) => {
    const out = [];
    for (let i = 0; i < texts.length;) {
      const part = [];
      let n = 0;
      while (i < texts.length && (!part.length || n + texts[i].length + 1 <= CHUNK_CHARS)) { n += texts[i].length + 1; part.push(texts[i++]); }
      out.push(...(await ask(part, from, to)));
    }
    return out;
  };

  // original json3 -> translated json3
  const translation = async (json, from, to) => {
    const list = sentences(json);
    if (!list.length) throw new Error('no caption text');
    const done = await translate(list.map((s) => s.text), code(from), code(to));
    return { events: list.map((s, i) => ({ tStartMs: s.start, dDurationMs: Math.max(1, s.end - s.start), segs: [{ utf8: done[i] || '' }] })) };
  };

  NS.fallback = { sentences, translation, code };
})();
