/*
 * Sentence splitting for dual subtitles.
 *
 * build() turns YouTube's json3 caption data (original + translation) into two cue lists that line up
 * sentence by sentence. It has no rules for any particular language. It only uses:
 *   - the time of each word (to find pauses),
 *   - the browser's Intl.Segmenter (sentence and word boundaries for 100+ languages),
 *   - matching the two languages by time.
 *
 * Rules:
 *   1. A sentence that fits on one line stays on one line.
 *   2. A longer sentence is split only where both languages can be split at about the same place
 *      (punctuation, or a clear pause in the speech).
 *   3. If they cannot be split at the same place, the sentence stays whole and wraps to two lines.
 *      Languages with different word order (English and Chinese, Japanese, Korean...) often cannot,
 *      and forcing a split would leave one or two words on one side and a long tail on the other.
 *   4. Only a sentence too long even for two lines is always split, at the best-matching place.
 *
 * Whenever it is not sure, build() returns null and the caller falls back to YouTube's own lines.
 * Works in the browser and in Node (for tests).
 */
(() => {
  'use strict';
  const NS = (globalThis.__dualSubs = globalThis.__dualSubs || {});

  const LINE_EM = 34;       // one line is at most this many font-sizes wide (about 34 CJK characters or 68 Latin letters)
  const LINE_UNITS = 68;    // the same limit in estimated units, used when nothing can be measured (tests)
  const SILENCE_MS = 3000;  // a gap this long between words always ends a cue
  const ABBR_PAUSE_MS = 500;
  const ALIGN_TOL = 0.12;   // two split points "match" when their positions (as a share of the sentence) differ by less than this

  const state = { last: null };
  const note = (reason, extra) => { state.last = Object.assign({ reason }, extra || {}); return null; };

  // ---------- text helpers ----------

  const WIDE = /[ᄀ-ᅟ⺀-〾ぁ-㏿㐀-䶿一-鿿ꀀ-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦]/;
  const MARK = /\p{M}/u;
  // Estimated width: wide (CJK) characters count 2, everything else 1.
  const width = (s) => {
    let w = 0;
    for (const ch of s) {
      if (MARK.test(ch)) continue;
      w += (WIDE.test(ch) || ch.codePointAt(0) >= 0x1F000) ? 2 : 1;
    }
    return w;
  };

  const NO_SPACE_LANG = /^(ja|zh|yue)/i;
  const norm = (text, lang) => {
    let s = text.replace(/\s+/g, ' ').trim();
    if (lang && NO_SPACE_LANG.test(lang)) s = s.replace(/(?<![a-zA-Z0-9])\s+(?![a-zA-Z0-9])/g, '');
    return s;
  };

  const segmenterCache = new Map();
  const segmenter = (lang, granularity) => {
    const key = (lang || '') + '|' + granularity;
    let s = segmenterCache.get(key);
    if (!s) {
      try { s = new Intl.Segmenter(lang || undefined, { granularity }); } catch (e) { s = new Intl.Segmenter(undefined, { granularity }); }
      segmenterCache.set(key, s);
    }
    return s;
  };

  const CLOSERS = '["\'”’）)\\]»」』】》〉]*';
  const CLAUSE_END = new RegExp('[,;:，、；：،؛—–]' + CLOSERS + '$');
  // Words that look like abbreviations (Mr. Dr. U.S. e.g.) only end a sentence when a pause follows.
  const ABBR = /^["'“‘(\[]*(?:\p{Lu}\p{L}{0,3}|\p{L}|(?:\p{L}{1,3}\.)+\p{L}{1,3})\.$/u;
  const OPENERS = /^[\p{Ps}\p{Pi}]$/u;
  const OPEN_ONLY = /^\s*[\p{Ps}\p{Pi}]+\s*$/u;

  // ---------- json3 -> timed words ----------

  const usableEvents = (json) => ((json && json.events) || []).filter((e) => e && e.segs && e.tStartMs !== undefined && !e.aAppend
    && e.segs.some((s) => s && typeof s.utf8 === 'string' && s.utf8.replace(/\s/g, '') !== ''));

  const tokens = (json, lang) => {
    const evs = ((json && json.events) || []).filter((e) => e && e.segs && e.tStartMs !== undefined && !e.aAppend);
    const toks = [];
    let lines = 0;
    let timedLines = 0;
    let endMs = 0;
    for (let i = 0; i < evs.length; i++) {
      const e = evs[i];
      const segs = e.segs.filter((s) => s && typeof s.utf8 === 'string' && s.utf8.replace(/\n/g, '') !== '');
      if (!segs.length) continue;
      lines++;
      const dur = e.dDurationMs || 0;
      endMs = Math.max(endMs, e.tStartMs + dur);
      const hasOffsets = segs.length > 1 && segs.some((s) => s.tOffsetMs !== undefined);
      if (hasOffsets) {
        timedLines++;
        for (let si = 0; si < segs.length; si++) {
          let x = segs[si].utf8.replace(/\n/g, ' ');
          // YouTube leaves out the space before the first word of each line; put it back (removed again for CJK).
          if (si === 0 && toks.length && !/^\s/.test(x) && !/\s$/.test(toks[toks.length - 1].x)) x = ' ' + x;
          const t = e.tStartMs + (segs[si].tOffsetMs || 0);
          // ls: this word starts one of YouTube's original lines. Time never goes backwards.
          toks.push({ t: toks.length ? Math.max(t, toks[toks.length - 1].t) : t, x, ls: si === 0 });
        }
        continue;
      }
      // No per-word times: split into words ourselves and spread the line's time by character position.
      let text = segs.map((s) => s.utf8).join('').replace(/\n/g, ' ');
      if (toks.length && !/^\s/.test(text) && !/\s$/.test(toks[toks.length - 1].x)) text = ' ' + text;
      const next = evs[i + 1];
      const span = Math.max(200, Math.min(dur || 4000, next ? next.tStartMs - e.tStartMs : dur || 4000));
      const pieces = [];
      let pending = '';
      for (const seg of segmenter(lang, 'word').segment(text)) {
        const str = seg.segment;
        if (seg.isWordLike) { pieces.push({ at: seg.index - pending.length, x: pending + str }); pending = ''; }
        else if (/^\s+$/.test(str) || OPENERS.test(str)) pending += str;
        else if (pieces.length && !pending) pieces[pieces.length - 1].x += str;
        else { pieces.push({ at: seg.index - pending.length, x: pending + str }); pending = ''; }
      }
      if (pending.trim() && pieces.length) pieces[pieces.length - 1].x += pending;
      const len = Math.max(1, text.length);
      for (const p of pieces) {
        const t = e.tStartMs + Math.round(span * Math.max(0, p.at) / len);
        toks.push({ t: toks.length ? Math.max(t, toks[toks.length - 1].t) : t, x: p.x, ls: p === pieces[0] });
      }
    }
    return { toks, timedRatio: lines ? timedLines / lines : 0, endMs };
  };

  // How long the speaker paused before word k (ms). YouTube only gives start times, so subtract
  // a rough "how long the previous word takes to say" from the gap between two start times.
  const HAN_OR_DIGIT = /[\p{Script=Han}\p{Nd}]/u;
  const speakMs = (s) => {
    let ms = 50;
    for (const ch of s) {
      if (/\s/.test(ch) || MARK.test(ch)) continue;
      ms += HAN_OR_DIGIT.test(ch) ? 250 : WIDE.test(ch) ? 130 : 70;
    }
    return ms;
  };
  const pauseBefore = (toks, k) => Math.max(0, toks[k].t - toks[k - 1].t - speakMs(toks[k - 1].x));

  const join = (toks, a, b) => { let s = ''; for (let i = a; i < b; i++) s += toks[i].x; return s; };

  // ---------- sentence and clause boundaries ----------

  // sent: words that start a sentence. clause: words that follow a comma or similar.
  // word: positions that are word boundaries (only computed when needed: CJK and Thai).
  const analyse = (toks, lang, wordTimed, needWords) => {
    let full = '';
    const contentStart = [];
    for (const k of toks) {
      const lead = k.x.length - k.x.trimStart().length;
      contentStart.push(full.length + lead);
      full += k.x;
    }
    const sent = new Set();
    let j = 0;
    for (const s of segmenter(lang, 'sentence').segment(full)) {
      const end = s.index + s.segment.length;
      if (end >= full.length) break;
      while (j < toks.length && contentStart[j] < end) j++;
      if (j <= 0 || j >= toks.length) continue;
      const last = toks[j - 1].x.trim();
      if (wordTimed && ABBR.test(last) && toks[j].t - toks[j - 1].t < ABBR_PAUSE_MS) continue;
      sent.add(j);
    }
    const clause = new Set();
    for (let i = 1; i < toks.length; i++) if (CLAUSE_END.test(toks[i - 1].x.trim())) clause.add(i);
    let word = null;
    if (needWords) {
      const bounds = new Set();
      for (const s of segmenter(lang, 'word').segment(full)) bounds.add(s.index);
      word = new Set();
      for (let i = 0; i < toks.length; i++) if (bounds.has(contentStart[i])) word.add(i);
    }
    return { sent, clause, word };
  };

  const punctuated = (analysis, tokenCount) => analysis.sent.size >= Math.max(2, tokenCount / 80);

  const cumW = (toks, tokW) => { const c = [0]; for (const k of toks) c.push(c[c.length - 1] + tokW(k)); return c; };

  // Step 1: whole sentences. Break at sentence ends and long silences; merge very short sentences into one line.
  const sentenceRanges = (toks, analysis, cw, oneLine) => {
    const n = toks.length;
    const starts = new Set([0]);
    for (const k of analysis.sent) starts.add(k);
    for (let i = 1; i < n; i++) if (toks[i].t - toks[i - 1].t >= SILENCE_MS) starts.add(i);
    const order = [...starts].sort((a, b) => a - b);
    const merged = [];
    for (let i = 0; i < order.length; i++) {
      const a = order[i];
      const b = i + 1 < order.length ? order[i + 1] : n;
      if (b <= a) continue;
      const cur = merged[merged.length - 1];
      if (cur && toks[a].t - toks[a - 1].t < 1200 && cw[b] - cw[cur[0]] <= oneLine) { cur[1] = b; continue; }
      merged.push([a, b]);
    }
    return merged;
  };

  // Step 2: should a sentence (D[a,b), F[fa,fb)) be split, and where? Split points [dIndex, fIndex] go into out.
  // c = { D, F, cD, cF, capD, capF, DA, FA, dTimed, fTimed }; cap = width of one line; F may be null.
  const splitPair = (c, a, b, fa, fb, out) => {
    const wD = c.cD[b] - c.cD[a];
    const hasF = !!c.F && fb > fa;
    const wF = hasF ? c.cF[fb] - c.cF[fa] : 0;
    const need = Math.max(wD / c.capD, hasF ? wF / c.capF : 0);   // how many lines the wider side needs
    if (need <= 1 || b - a < 2) return;
    const must = need > 2;
    const parts = Math.ceil(need);
    const target = must ? Math.floor(parts / 2) / parts : 0.5;

    // Where the other line can be split: after punctuation, or at a clear pause when it has real times.
    const fGood = [];
    if (hasF) {
      for (let j = fa + 1; j < fb; j++) {
        if (OPEN_ONLY.test(c.F[j - 1].x)) continue;
        if (c.FA.word && !c.FA.word.has(j)) continue;
        const p = c.fTimed ? pauseBefore(c.F, j) : 0;
        if (c.FA.sent.has(j) || c.FA.clause.has(j) || p >= 400 || (c.F[j].ls && p >= 250)) fGood.push(j);
      }
    }

    let best = null;
    for (let k = a + 1; k < b; k++) {
      const left = c.cD[k] - c.cD[a];
      const right = wD - left;
      if (left < 0.18 * c.capD || right < 0.18 * c.capD) continue;
      const f = left / wD;
      const dClause = c.DA.clause.has(k) || c.DA.sent.has(k);
      const dPause = c.dTimed ? pauseBefore(c.D, k) : 0;
      if (!must) {
        if (!(dClause || dPause >= 250)) continue;          // optional split: only at punctuation or a pause
        if (left > c.capD || right > c.capD) continue;      // pointless if a half still does not fit one line
      }
      let j = fa;
      let aligned = false;
      let gap = 0;
      if (hasF) {
        let bestGap = Infinity;
        for (const cand of fGood) {
          const d = Math.abs((c.cF[cand] - c.cF[fa]) / wF - f);
          if (d < bestGap) { bestGap = d; j = cand; }
        }
        aligned = bestGap <= ALIGN_TOL;
        gap = bestGap;
        if (aligned) {
          const fl = c.cF[j] - c.cF[fa];
          if (!must && (fl > c.capF || wF - fl > c.capF)) continue;
        } else {
          if (!must) continue;                              // no matching place: keep the sentence whole
          // Must split but nothing matches: cut the other line at the same share, on a word boundary if possible.
          const want = c.cF[fa] + f * wF;
          j = fa + 1;
          while (j < fb - 1 && c.cF[j] < want) j++;
          if (c.FA.word) {
            for (let d = 0; d <= 3; d++) {
              if (j + d < fb && c.FA.word.has(j + d)) { j += d; break; }
              if (j - d > fa && c.FA.word.has(j - d)) { j -= d; break; }
            }
          }
          j = Math.max(fa, Math.min(fb, j));
        }
      }
      let score = -4 * Math.abs(f - target) + (dClause ? 2 : 0) + Math.min(1.5, dPause / 300);
      if (hasF) score += aligned ? 2 - 8 * gap : -1.5;
      if (!best || score > best.score) best = { k, j, score };
    }
    if (!best) return;
    splitPair(c, a, best.k, fa, best.j, out);
    out.push([best.k, best.j]);
    splitPair(c, best.k, b, best.j, fb, out);
  };

  // Start and end time of each cue (ms). Times always come from the original, the only real speech times.
  const cueTimes = (clock, cuts, endMs) => {
    const n = cuts.length - 1;
    const times = [];
    let prevStart = -1;
    for (let i = 0; i < n; i++) {
      const has = cuts[i + 1] > cuts[i];
      let start = cuts[i] < clock.length ? clock[cuts[i]].t : endMs;
      if (start <= prevStart) start = prevStart + 1;
      prevStart = start;
      times.push({ start, last: has ? clock[cuts[i + 1] - 1].t : start });
    }
    for (let i = 0; i < n; i++) {
      let end = i + 1 < n ? times[i + 1].start : Math.max(endMs, times[i].last + 1500);
      if (end - times[i].last > 3500) end = times[i].last + 2500;
      if (end <= times[i].start) end = times[i].start + 1;
      times[i].end = end;
    }
    return times;
  };

  const cuesFrom = (toks, cuts, times, lang) => times.map((tm, i) => ({
    start: tm.start / 1000, end: tm.end / 1000, content: norm(join(toks, cuts[i], cuts[i + 1]), lang),
  }));

  // ---------- map the other line onto the leading line ----------

  const lowerBound = (toks, t) => {
    let lo = 0;
    let hi = toks.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (toks[mid].t < t) lo = mid + 1; else hi = mid; }
    return lo;
  };

  const anchorKey = (x) => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const anchorable = (w) => (w.length >= 2 && /\p{N}/u.test(w)) || (w.length >= 4 && /^[\p{Script=Latin}\p{N}]+$/u.test(w));
  const anchorSet = (toks, a, b) => {
    const s = new Set();
    for (let i = a; i < b; i++) { const w = anchorKey(toks[i].x); if (anchorable(w)) s.add(w); }
    return s;
  };

  // Once the leading line D is cut into ranges, find where each cut falls in the other line F.
  // Returns cuts: cue i starts at F[cuts[i]].
  // followerWordTimed: F is the original (real word times) and D the translation (rough times).
  const mapFollower = (F, FA, D, DA, ranges, followerWordTimed) => {
    const n = ranges.length;
    const cuts = new Array(n + 1).fill(-1);
    cuts[0] = 0;
    cuts[n] = F.length;
    const isSentence = (i) => DA.sent.has(ranges[i][0]);
    const maxTau = followerWordTimed ? 2500 : 1800;

    // Pass 1: by time. Every cut when F is the translation; only sentence boundaries when F is the original.
    let prev = 0;
    let prevI = 0;
    for (let i = 1; i < n; i++) {
      if (followerWordTimed && !isSentence(i)) continue;
      const b = D[ranges[i][0]].t;
      const durPrev = b - D[ranges[prevI][0]].t;
      let nextI = i + 1;
      if (followerWordTimed) while (nextI < n && !isSentence(nextI)) nextI++;
      const durNext = (nextI < n ? D[ranges[nextI][0]].t : b + 4000) - b;
      const tau = Math.max(followerWordTimed ? 600 : 300, Math.min(maxTau, (followerWordTimed ? 0.8 : 0.6) * Math.min(durPrev, durNext)));
      // Words that appear identically in both languages (numbers, names) are landmarks:
      // one that only appears in the previous sentence must not be cut into the next one, and vice versa.
      const before = anchorSet(D, Math.max(ranges[prevI][0], ranges[i][0] - 30), ranges[i][0]);
      const after = anchorSet(D, ranges[i][0], Math.min(ranges[i][1], ranges[i][0] + 30));
      const reach = followerWordTimed ? tau : Math.max(tau, 1300);
      const span = followerWordTimed ? tau : Math.max(tau, 900);
      const lo = Math.max(prev + 1, lowerBound(F, b - reach));
      const side = [];
      for (let k = lo; k < F.length && F[k].t <= b + reach; k++) {
        const w = anchorKey(F[k].x);
        side.push(!anchorable(w) ? 0 : before.has(w) && !after.has(w) ? -1 : after.has(w) && !before.has(w) ? 1 : 0);
      }
      const wrongIfCutAt = (k) => {
        let wrong = 0;
        for (let x = 0; x < side.length; x++) if ((lo + x < k && side[x] === 1) || (lo + x >= k && side[x] === -1)) wrong++;
        return wrong;
      };
      let best = -1;
      let bestScore = -Infinity;
      const atSentence = isSentence(i);
      for (let k = lo; k < F.length && F[k].t <= b + reach; k++) {
        if (OPEN_ONLY.test(F[k - 1].x)) continue;
        let score = -2.5 * Math.abs(F[k].t - b) / span - 3 * wrongIfCutAt(k);
        if (FA.sent.has(k)) score += atSentence ? 3 : 0.6; else if (FA.clause.has(k)) score += atSentence ? 0.8 : 1.6;
        if (FA.word && !FA.word.has(k)) score -= 1.5;
        if (followerWordTimed) {
          const pause = pauseBefore(F, k);
          if (pause >= 250) score += Math.min(2, pause / 200);
          if (F[k].ls) score += 0.8;
        }
        if (score > bestScore) { bestScore = score; best = k; }
      }
      if (best < 0) {
        best = Math.max(prev, lowerBound(F, b));
        if (FA.word) {
          for (let d = 1; d <= 4 && !FA.word.has(best); d++) {
            if (best + d < F.length && FA.word.has(best + d)) { best += d; break; }
            if (best - d > prev && FA.word.has(best - d)) { best -= d; break; }
          }
        }
      }
      cuts[i] = best;
      prev = best;
      prevI = i;
    }
    if (!followerWordTimed) return cuts;

    // Pass 2 (original follows translation): the extra cuts inside long sentences. Word order differs, so time
    // is no help inside a sentence. Instead: the translation is cut at some share of the sentence; look for the
    // clearest pause in the original near the same share.
    const cum = (toks) => { const c = [0]; for (const k of toks) c.push(c[c.length - 1] + width(k.x.trim())); return c; };
    const cF = cum(F);
    const cD = cum(D);
    let i = 1;
    while (i < n) {
      if (cuts[i] >= 0) { i++; continue; }
      const i1 = i;
      while (i < n && cuts[i] < 0) i++;
      const i2 = i - 1;
      const A = cuts[i1 - 1];
      const B = cuts[i2 + 1];
      const dA = ranges[i1 - 1][0];
      const dB = i2 + 1 < n ? ranges[i2 + 1][0] : D.length;
      const wD = Math.max(1, cD[dB] - cD[dA]);
      const wF = Math.max(1, cF[B] - cF[A]);
      let last = A;
      for (let j = i1; j <= i2; j++) {
        const f = (cD[ranges[j][0]] - cD[dA]) / wD;
        let best = -1;
        let bestScore = -Infinity;
        for (let k = last + 1; k < B; k++) {
          if (OPEN_ONLY.test(F[k - 1].x)) continue;
          let score = Math.min(3, pauseBefore(F, k) / 150) - 6 * Math.abs((cF[k] - cF[A]) / wF - f);
          if (FA.word && !FA.word.has(k)) score -= 2;
          if (score > bestScore) { bestScore = score; best = k; }
        }
        if (best < 0) best = last;
        cuts[j] = best;
        last = best;
      }
    }
    return cuts;
  };

  // ---------- widths ----------
  // measure (optional) = { o: word => px, t: word => px, capO, capT } from the page, using the real fonts.
  // Without it (tests), widths are estimated in units and one line is LINE_UNITS wide.
  const dims = (measure) => {
    const unitW = (k) => width(k.x.replace(/\s+/g, ' '));
    if (!measure) return { wO: unitW, wT: unitW, capO: LINE_UNITS, capT: LINE_UNITS, px: false };
    return { wO: measure.o, wT: measure.t, capO: measure.capO, capT: measure.capT, px: true };
  };

  // ---------- captions uploaded by the creator ----------
  // YouTube's machine translation sometimes puts the first words of the next line at the end of this one:
  //   "Yeah."                          -> "うん。実は"        next: "、私は何年も…"
  //   "…my little boy all the time."   -> "…很难过。是的"     next: "。"            ("Yeah.")
  //   "I love you, Miles."             -> "Te amo, Miles. ¿"  next: "No te cuidarán como nosotros?"
  //   "…do great big things."          -> "…싶어합니다. 나쁘지" next: "않네, 꼬마야."   ("Not bad, kid.")
  // The piece after the translation's last full stop is moved to the start of the next line when
  //   - it is only an opening mark (¿ ¡ « …), or
  //   - the original line ends a sentence and the next translation line starts like a continuation
  //     (、 , … a lower-case letter) or is nothing but punctuation, or
  //   - the original line ends a sentence and the part before the piece has as many sentences as the original
  //     (so the piece is extra). Short pieces only.
  const STOP = '.!?。．！？…';
  const SENT_END = new RegExp('[' + STOP + ']' + CLOSERS + '$');
  const TAIL = new RegExp('^([\\s\\S]*[' + STOP + ']' + CLOSERS + ')\\s*([^' + STOP + ']+)$');
  const STOPS = new RegExp('[' + STOP + ']+', 'g');
  const CONTINUES = /^\s*(?:[、，,…‥;；:：\-—–]|\p{Ll})/u;
  const ONLY_PUNCT = /^[\p{P}\s]*$/u;
  const ONLY_OPEN = /^[\p{Ps}\p{Pi}¿¡]+$/u;
  const textOf = (e) => e.segs.map((s) => (s && typeof s.utf8 === 'string' ? s.utf8 : '')).join('');
  const stops = (s) => (s.match(STOPS) || []).length;
  const moveStrayTails = (evs, byStart, transLang) => {
    let moved = 0;
    for (let i = 0; i < evs.length; i++) {
      const a = byStart.get(evs[i].tStartMs);
      if (!a) continue;
      const m = textOf(a).trim().match(TAIL);
      if (!m) continue;
      const head = m[1].trim();
      const tail = m[2].trim();
      if (!head || !tail) continue;
      if (/\d$/.test(head.replace(/[.!?。．！？…]+$/, '')) && /^\d/.test(tail)) continue;   // 3.5
      const open = ONLY_OPEN.test(tail);
      const b = i + 1 < evs.length ? byStart.get(evs[i + 1].tStartMs) : null;
      if (!b || b === a) {
        // a dangling opening mark at the very end: drop it
        if (open) { byStart.set(a.tStartMs, Object.assign({}, a, { segs: [{ utf8: head }] })); moved++; }
        continue;
      }
      const tb = textOf(b);
      if (!open) {
        const oa = textOf(evs[i]).trim();
        if (!SENT_END.test(oa)) continue;
        const sure = CONTINUES.test(tb) || ONLY_PUNCT.test(tb);
        if (width(tail) > (sure ? 24 : 16)) continue;
        if (!sure && stops(oa) !== stops(head)) continue;
      }
      const rest = tb.replace(/^\s+/, '');
      const glue = open || NO_SPACE_LANG.test(transLang || '') || !/^\p{L}/u.test(rest) ? '' : ' ';
      byStart.set(a.tStartMs, Object.assign({}, a, { segs: [{ utf8: head }] }));
      byStart.set(b.tStartMs, Object.assign({}, b, { segs: [{ utf8: tail + glue + rest }] }));
      moved++;
    }
    // "je t'aime, Miles." for "I love you, Miles.": a new sentence in the original, lower case in the translation
    for (let i = 0; i < evs.length; i++) {
      const b = byStart.get(evs[i].tStartMs);
      if (!b || !/^\s*\p{Lu}/u.test(textOf(evs[i]))) continue;
      const prev = i > 0 ? byStart.get(evs[i - 1].tStartMs) : null;
      if (prev && !SENT_END.test(textOf(prev).trim())) continue;
      const tb = textOf(b);
      const k = tb.search(/\S/);
      if (k < 0 || !/\p{Ll}/u.test(tb[k])) continue;
      let up = tb[k];
      try { up = tb[k].toLocaleUpperCase(transLang || undefined); } catch (e) { up = tb[k].toUpperCase(); }
      byStart.set(b.tStartMs, Object.assign({}, b, { segs: [{ utf8: tb.slice(0, k) + up + tb.slice(k + 1) }] }));
    }
    return moved;
  };

  // Already cut line by line, so each line is kept as it is (no merging, no re-cutting). The only change:
  // a line too long for one row is split in two when original and translation can be split at the same place.
  const buildManual = (origJson, origLang, transJson, transLang, measure) => {
    const evs = usableEvents(origJson);
    if (evs.length < 2) return note('too-few-lines', { events: evs.length });
    for (let i = 1; i < evs.length; i++) {
      // overlapping lines (several on screen at once) are left alone
      if (evs[i].tStartMs < evs[i - 1].tStartMs + (evs[i - 1].dDurationMs || 0) - 1) return note('manual-overlapping');
    }
    let byStart = null;
    if (transJson && transJson.events) {
      byStart = new Map();
      for (const e of usableEvents(transJson)) if (!byStart.has(e.tStartMs)) byStart.set(e.tStartMs, e);
      let matched = 0;
      for (const e of evs) if (byStart.has(e.tStartMs)) matched++;
      if (matched < evs.length * 0.9) return note('manual-translation-mismatch', { matched, events: evs.length });
    }
    const moved = byStart ? moveStrayTails(evs, byStart, transLang) : 0;
    const m = dims(measure);
    const o = [];
    const t = byStart ? [] : null;
    let splitCount = 0;
    for (let i = 0; i < evs.length; i++) {
      const e = evs[i];
      const te = byStart ? byStart.get(e.tStartMs) : null;
      const startMs = e.tStartMs;
      const endMs = e.dDurationMs ? startMs + e.dDurationMs : (evs[i + 1] ? evs[i + 1].tStartMs : startMs + 3000);
      const U = tokens({ events: [Object.assign({}, e, { dDurationMs: endMs - startMs })] }, origLang).toks;
      const V = te ? tokens({ events: [Object.assign({}, te, { tStartMs: startMs, dDurationMs: endMs - startMs })] }, transLang).toks : [];
      let cuts = [];
      if (U.length >= 2) {
        const hasF = V.length > 0;
        splitPair({
          D: U, F: hasF ? V : null, cD: cumW(U, m.wO), cF: hasF ? cumW(V, m.wT) : null, capD: m.capO, capF: m.capT,
          DA: analyse(U, origLang, false, false), FA: hasF ? analyse(V, transLang, false, true) : null, dTimed: false, fTimed: false,
        }, 0, U.length, 0, V.length, cuts);
        const marks = [startMs].concat(cuts.map((c) => U[c[0]].t), [endMs]);
        for (let k = 1; k < marks.length; k++) if (marks[k] - marks[k - 1] < 800) { cuts = []; break; }   // a piece under 0.8 s: don't split
      }
      if (cuts.length) splitCount++;
      let pd = 0;
      let pf = 0;
      let ps = startMs;
      const push = (d1, f1, until) => {
        o.push({ start: ps / 1000, end: until / 1000, content: norm(join(U, pd, d1), origLang) });
        if (t) t.push({ start: ps / 1000, end: until / 1000, content: norm(join(V, pf, f1), transLang) });
        pd = d1; pf = f1; ps = until;
      };
      for (const [k, j] of cuts) push(k, j, U[k].t);
      push(U.length, V.length, endMs);
    }
    state.last = { reason: 'ok', driver: 'manual', cues: o.length, events: evs.length, split: splitCount, moved, hasTranslation: !!t, px: m.px, lineO: Math.round(m.capO), lineT: Math.round(m.capT) };
    return { o, t };
  };

  // ---------- entry ----------
  // origJson / transJson: YouTube json3. Returns { o, t } (lists of { start, end, content } in seconds; t may be null),
  // or null when the captions should be shown as YouTube cut them.
  const build = (origJson, origLang, transJson, transLang, measure) => {
    try {
      if (!origJson || !origJson.events) return note('no-original');
      const O = tokens(origJson, origLang);
      if (O.toks.length < 8 || O.timedRatio < 0.5) return buildManual(origJson, origLang, transJson, transLang, measure);
      const T = transJson && transJson.events ? tokens(transJson, transLang) : null;
      const OA = analyse(O.toks, origLang, true, false);
      const TA = T && T.toks.length >= 4 ? analyse(T.toks, transLang, false, true) : null;

      // The leading line is the one with punctuation. Auto-captions often have none (Japanese, German...),
      // and then the translation (which YouTube punctuates) decides where sentences end.
      let driver;
      if (punctuated(OA, O.toks.length)) driver = 'o';
      else if (TA && punctuated(TA, T.toks.length)) driver = 't';
      else return note('no-punctuation', { hasTranslation: !!TA });

      const m = dims(measure);
      const wOf = { o: m.wO, t: m.wT };
      const capOf = { o: m.capO, t: m.capT };
      const d = driver;
      const f = driver === 'o' ? 't' : 'o';
      const D = d === 'o' ? O.toks : T.toks;
      const DA = d === 'o' ? OA : TA;
      const hasF = d === 't' || !!TA;
      const F = hasF ? (f === 'o' ? O.toks : T.toks) : null;
      const FA = hasF ? (f === 'o' ? analyse(O.toks, origLang, true, true) : TA) : null;
      const cD = cumW(D, wOf[d]);
      const cF = hasF ? cumW(F, wOf[f]) : null;

      const sentences = sentenceRanges(D, DA, cD, 0.55 * capOf[d]);
      if (sentences.length < 2) return note('too-few-cues');
      const fStarts = hasF ? mapFollower(F, FA, D, DA, sentences, f === 'o') : null;

      const ctx = { D, F, cD, cF, capD: capOf[d], capF: capOf[f], DA, FA, dTimed: d === 'o', fTimed: f === 'o' };
      let pieces = [];
      sentences.forEach((r, i) => {
        const f0 = hasF ? fStarts[i] : 0;
        const f1 = hasF ? fStarts[i + 1] : 0;
        const cutsIn = [];
        splitPair(ctx, r[0], r[1], f0, f1, cutsIn);
        let pd = r[0];
        let pf = f0;
        for (const [k, j] of cutsIn) { pieces.push({ d0: pd, d1: k, f0: pf, f1: j }); pd = k; pf = j; }
        pieces.push({ d0: pd, d1: r[1], f0: pf, f1 });
      });

      // A cue shown for under 0.7 s is merged into the next one (or the previous one).
      const clock = O.toks;
      const startOf = (p) => clock[Math.min(clock.length - 1, d === 'o' ? p.d0 : p.f0)].t;
      const fits = (d0, d1, f0, f1) => cD[d1] - cD[d0] <= 2 * capOf[d] && (!hasF || cF[f1] - cF[f0] <= 2 * capOf[f]);
      const kept = [];
      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i];
        const next = pieces[i + 1];
        const dur = next ? startOf(next) - startOf(p) : Infinity;
        if (dur < 700) {
          if (next && fits(p.d0, next.d1, p.f0, next.f1)) { next.d0 = p.d0; next.f0 = p.f0; continue; }
          const prev = kept[kept.length - 1];
          if (prev && fits(prev.d0, p.d1, prev.f0, p.f1)) { prev.d1 = p.d1; prev.f1 = p.f1; continue; }
        }
        kept.push(p);
      }
      pieces = kept;
      if (pieces.length < 2) return note('too-few-cues');

      const cutsD = pieces.map((p) => p.d0).concat([D.length]);
      const cutsF = hasF ? pieces.map((p) => p.f0).concat([F.length]) : null;
      const cutsO = d === 'o' ? cutsD : cutsF;
      const cutsT = d === 't' ? cutsD : cutsF;
      const times = cueTimes(O.toks, cutsO, T ? Math.max(T.endMs, O.endMs) : O.endMs);
      const o = cuesFrom(O.toks, cutsO, times, origLang);
      const t = cutsT ? cuesFrom(T.toks, cutsT, times, transLang) : null;
      state.last = { reason: 'ok', driver, cues: o.length, hasTranslation: !!t, px: m.px, lineO: Math.round(capOf.o), lineT: Math.round(capOf.t) };
      return { o, t };
    } catch (e) {
      return note('error', { message: String((e && e.message) || e) });
    }
  };

  // ---------- YouTube's own lines (used when build() returns null or smart split is off) ----------
  // Each caption event becomes one cue, shown until the next one starts.
  const basic = (json, lang) => {
    const evs = usableEvents(json);
    return evs.map((e, i) => {
      const start = e.tStartMs / 1000;
      let end = (e.tStartMs + (e.dDurationMs || 3000)) / 1000;
      if (evs[i + 1]) end = Math.min(end, evs[i + 1].tStartMs / 1000);
      if (end <= start) end = start + 0.5;
      return { start, end, content: norm(e.segs.map((s) => (s && s.utf8) || '').join(''), lang) };
    }).filter((c) => c.content);
  };

  NS.split = { build, basic, state, width, norm, LINE_EM, _internals: { tokens, analyse, pauseBefore, usableEvents } };
})();
