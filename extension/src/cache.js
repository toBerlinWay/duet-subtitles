/*
 * Translated captions are fetched from YouTube at most once per video, track and language,
 * and kept for 7 days in IndexedDB. YouTube rate-limits translated captions per IP
 * (it answers 429 when asked too often), so asking less often matters.
 */
(() => {
  'use strict';
  const NS = (globalThis.__dualSubs = globalThis.__dualSubs || {});

  const DB_NAME = 'dual-subs-translations';
  const MAX_ITEMS = 40;
  const TTL_MS = 7 * 24 * 3600 * 1000;
  const memory = new Map();
  const inflight = new Map();
  const stats = { network: 0, memory: 0, stored: 0, shared: 0 };

  // Same video + track + target language = same translation, whatever the signed URL looks like.
  const keyOf = (href) => {
    const u = new URL(href, 'https://www.youtube.com');
    const g = (k) => u.searchParams.get(k) || '';
    return [g('v'), g('lang'), g('kind'), g('name'), g('tlang')].join('|');
  };

  const open = () => new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('no indexedDB')); return; }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('translations')) db.createObjectStore('translations', { keyPath: 'key' }).createIndex('savedAt', 'savedAt');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('blocked'));
  });
  const run = async (mode, fn) => {
    const db = await open();
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction('translations', mode);
        const req = fn(tx.objectStore('translations'));
        tx.oncomplete = () => resolve(req ? req.result : undefined);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    } finally { db.close(); }
  };
  let store = {
    get: (key) => run('readonly', (s) => s.get(key)),
    put: (rec) => run('readwrite', (s) => s.put(rec)),
    del: (key) => run('readwrite', (s) => s.delete(key)),
    prune: async (max) => {
      const keys = await run('readonly', (s) => s.index('savedAt').getAllKeys());
      if (keys.length > max) await run('readwrite', (s) => { for (const k of keys.slice(0, keys.length - max)) s.delete(k); return null; });
    },
  };

  const read = async (key) => {
    try {
      const rec = await store.get(key);
      if (!rec) return null;
      if (Date.now() - Number(rec.savedAt || 0) > TTL_MS) { await store.del(key); return null; }
      return rec.json && Array.isArray(rec.json.events) ? rec.json : null;
    } catch (e) { return null; }
  };
  const write = async (key, json) => {
    try { await store.put({ key, savedAt: Date.now(), json }); await store.prune(MAX_ITEMS); } catch (e) { /* memory only */ }
  };

  // Resolves to the json3 translation. Rejects with the failed Response (or an Error).
  const translation = (href, headers) => {
    const key = keyOf(href);
    if (memory.has(key)) { stats.memory++; return Promise.resolve(memory.get(key)); }
    if (inflight.has(key)) stats.shared++;
    else {
      const doFetch = NS.rawFetch || fetch;
      const job = (async () => {
        const stored = await read(key);
        if (stored) { stats.stored++; memory.set(key, stored); return stored; }
        stats.network++;
        // One request only. When YouTube answers 429, asking again within seconds keeps the limit going;
        // page.js asks again minutes later instead.
        const res = await doFetch(href, { headers, credentials: 'include' });
        if (!res.ok) throw res;
        const json = await res.json();
        memory.set(key, json);
        if (memory.size > MAX_ITEMS) memory.delete(memory.keys().next().value);
        write(key, json);
        return json;
      })();
      inflight.set(key, job);
      job.then(() => inflight.delete(key), () => inflight.delete(key));
    }
    return inflight.get(key);
  };

  // Same memory + 7-day store for a translation made some other way (the Google backup): make() runs once per key.
  const remember = (key, make) => {
    if (memory.has(key)) { stats.memory++; return Promise.resolve(memory.get(key)); }
    if (!inflight.has(key)) {
      const job = (async () => {
        const stored = await read(key);
        if (stored) { stats.stored++; memory.set(key, stored); return stored; }
        const json = await make();
        memory.set(key, json);
        if (memory.size > MAX_ITEMS) memory.delete(memory.keys().next().value);
        write(key, json);
        return json;
      })();
      inflight.set(key, job);
      job.then(() => inflight.delete(key), () => inflight.delete(key));
    }
    return inflight.get(key);
  };

  NS.cache = { translation, remember, stats, keyOf, _setStore: (s) => { store = s; } };
})();
