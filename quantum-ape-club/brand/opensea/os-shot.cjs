const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ proxy: { server: process.env.https_proxy } });
  const p = await b.newPage({ viewport: { width: 1500, height: 2000 }, deviceScaleFactor: 2 });
  await p.goto('file://' + __dirname + '/sheet.html');
  await p.waitForTimeout(2500);
  const d = __dirname + '/';
  await p.locator('#pfp').screenshot({ path: d + 'tmp-pfp.png', scale: 'css' });
  await p.locator('#banner').screenshot({ path: d + 'banner.png' });
  await p.locator('#feat').screenshot({ path: d + 'featured.png' });
  // profile: 1000x1000 at 1x is already big; render it at 2x then keep
  await p.locator('#pfp').screenshot({ path: d + 'profile.png', scale: 'css' });
  await b.close();
})();
