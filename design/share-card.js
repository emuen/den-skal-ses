/* Makes the pictures the app is known by outside itself: the card for a link to it (assets/site-card.jpg) and its icon
   (assets/icon-hat.png). Run it after a change to their .html files: node design/share-card.js */
"use strict";
const { chromium } = require('playwright-core'), path = require('path');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] });
  for (const [from, to, width, height] of [['share-card.html', 'site-card.jpg', 1200, 630], ['icon.html', 'icon-hat.png', 192, 192]]) {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto('file://' + path.join(__dirname, from)); await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(__dirname, '../assets', to), ...(to.endsWith('.jpg') ? { quality: 92 } : {}) });
  }
  await browser.close();
})();
