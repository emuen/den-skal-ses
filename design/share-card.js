/* Makes assets/share-card.png from share-card.html. Run it after a change to the card: node design/share-card.js */
"use strict";
const { chromium } = require('playwright-core'), path = require('path');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 1200 } });
  await page.goto('file://' + path.join(__dirname, 'share-card.html')); await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(__dirname, '../assets/share-card.png') }); await browser.close();
})();
