// Renders sheet.html into the site's icons and share card (web/public).
const { chromium } = require('playwright');
const out = __dirname + '/../../web/public/';
(async () => {
  const b = await chromium.launch({ proxy: { server: process.env.https_proxy } });
  const p = await b.newPage({ viewport: { width: 1300, height: 1400 } });
  await p.goto('file://' + __dirname + '/sheet.html');
  await p.waitForTimeout(2500);
  await p.locator('#icon').screenshot({ path: out + 'icon-512.png', omitBackground: true });
  await p.locator('#og').screenshot({ path: out + 'og.png' });
  await b.close();
})();
