// 開一個獨立的 Chrome（臨時設定檔、不登入、不同步），透過管道用 DevTools Protocol 控制它，
// 並把開發中的外掛載進去。測完呼叫 close() 就整個關掉。
'use strict';
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE_PROFILE = path.join(__dirname, '..', 'chrome-test-profile');

// options.lang: browser UI language (e.g. 'zh-TW'), which the extension uses for its own text.
// options.profile: a separate profile folder name, so two test browsers can run at the same time
//   (Chrome refuses to open one profile twice). Tools that only render or download use 'aux'.
async function launch(extensionDir, options = {}) {
  const PROFILE = options.profile ? BASE_PROFILE + '-' + options.profile : BASE_PROFILE;
  fs.mkdirSync(PROFILE, { recursive: true });
  // 預設不開視窗（背景模式）：不會跳到螢幕上搶焦點，視窗被擋住時滑鼠鍵盤事件也不會漏。
  // 想看它跑：先設環境變數 DUALSUB_SHOW=1。
  const headless = process.env.DUALSUB_SHOW !== '1';
  const proc = spawn(CHROME, [
    ...(headless ? ['--headless=new'] : []),
    '--user-data-dir=' + PROFILE,
    '--remote-debugging-pipe',
    '--enable-unsafe-extension-debugging',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-sync',
    '--disable-default-apps',
    '--mute-audio',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
    '--disable-features=CalculateNativeWinOcclusion',
    '--window-size=1400,900',
    ...(options.lang ? ['--lang=' + options.lang, '--accept-lang=' + options.lang] : []),
    // DUALSUB_PROXY (e.g. socks5://127.0.0.1:17891): route the test browser through another exit IP
    // when YouTube asks it to "sign in to confirm you're not a bot".
    ...(process.env.DUALSUB_PROXY ? ['--proxy-server=' + process.env.DUALSUB_PROXY] : []),
    'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });

  const toChrome = proc.stdio[3];
  const fromChrome = proc.stdio[4];
  let seq = 0;
  const pending = new Map();
  const listeners = [];
  let buf = Buffer.alloc(0);
  fromChrome.on('data', (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    let idx;
    while ((idx = buf.indexOf(0)) >= 0) {
      const msg = JSON.parse(buf.subarray(0, idx).toString('utf8'));
      buf = buf.subarray(idx + 1);
      if (msg.id && pending.has(msg.id)) {
        const p = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) p.rej(new Error(p.method + ': ' + msg.error.message)); else p.res(msg.result);
      } else if (msg.method) {
        for (const fn of listeners) fn(msg);
      }
    }
  });
  let exited = false;
  proc.on('exit', () => { exited = true; for (const p of pending.values()) p.rej(new Error('chrome exited')); });

  const send = (method, params = {}, sessionId) => {
    if (exited) return Promise.reject(new Error('chrome exited'));
    const id = ++seq;
    const msg = { id, method, params };
    if (sessionId) msg.sessionId = sessionId;
    toChrome.write(JSON.stringify(msg) + '\0');
    return new Promise((res, rej) => pending.set(id, { res, rej, method }));
  };

  const version = await send('Browser.getVersion');
  let extensionId = null;
  if (extensionDir) extensionId = (await send('Extensions.loadUnpacked', { path: extensionDir })).id;

  // 開一個分頁並接上去
  const newPage = async (url = 'about:blank') => {
    const { targetId } = await send('Target.createTarget', { url });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (method, params) => send(method, params, sessionId);
    await s('Page.enable');
    await s('Runtime.enable');
    // 背景模式的瀏覽器會自稱 HeadlessChrome，網站可能因此不給看；改回一般的名字
    if (/HeadlessChrome/.test(version.userAgent || '')) await s('Emulation.setUserAgentOverride', { userAgent: version.userAgent.replace('HeadlessChrome', 'Chrome') }).catch(() => {});
    const evaluate = async (expression, timeoutMs = 60000) => {
      const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout: timeoutMs });
      if (r.exceptionDetails) {
        const d = r.exceptionDetails;
        throw new Error('page error: ' + ((d.exception && (d.exception.description || d.exception.value)) || d.text));
      }
      return r.result.value;
    };
    return { targetId, sessionId, send: s, evaluate, on: (fn) => listeners.push((m) => { if (m.sessionId === sessionId) fn(m); }) };
  };

  const close = async () => {
    try { await send('Browser.close'); } catch (e) { /* already gone */ }
    await new Promise((r) => setTimeout(r, 1500));
    if (!exited) { try { proc.kill(); } catch (e) { /* ignore */ } }
  };

  return { version: version.product, extensionId, send, newPage, close, profileDir: PROFILE };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
module.exports = { launch, sleep, PROFILE: BASE_PROFILE };
