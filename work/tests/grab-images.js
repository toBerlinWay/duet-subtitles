// Save images from URLs using the test Chrome (some image hosts refuse plain downloads).
// Usage: node grab-images.js <output folder> <url> [url ...]
'use strict';
const fs = require('fs');
const path = require('path');
const { launch, sleep } = require('./pipe-chrome');
const [outDir, ...urls] = process.argv.slice(2);

(async () => {
  const b = await launch(null, { profile: 'aux' });
  try {
    const page = await b.newPage('about:blank');
    await page.send('Network.enable');
    fs.mkdirSync(outDir, { recursive: true });
    for (const url of urls) {
      let reqId = null;
      let status = 0;
      const off = (m) => {
        if (m.method === 'Network.responseReceived' && m.params.type === 'Document') { reqId = m.params.requestId; status = m.params.response.status; }
      };
      page.on(off);
      await page.send('Page.navigate', { url });
      await sleep(3500);
      const name = url.split('/').slice(-2).join('_').replace(/\?.*$/, '');
      if (reqId && status === 200) {
        const r = await page.send('Network.getResponseBody', { requestId: reqId });
        fs.writeFileSync(path.join(outDir, name), r.base64Encoded ? Buffer.from(r.body, 'base64') : r.body);
        console.log('saved', name, status);
      } else console.log('failed', name, status);
    }
  } finally {
    await b.close();
  }
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
