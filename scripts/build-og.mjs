// Makes public/og.png (the link preview image) from the running site. Run: npm run dev, then npm run og
import { chromium } from 'playwright-core';
const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.addInitScript(() => sessionStorage.setItem('booted', '1'));
await page.goto(process.argv[2] ?? 'http://localhost:4321/');
await page.addStyleTag({ content: `header, .status, .actions, .crash, .role, #recorder { display: none !important }
  .grid { min-height: 630px !important; padding-top: 0 !important; grid-template-rows: 1fr !important } .copy { padding: 0 !important }
  h1 { font-size: 156px !important } .tagline { font-size: 46px !important } canvas { height: 470px !important }` });
await page.waitForTimeout(1500);
await page.screenshot({ path: 'public/og.png' });
await browser.close();
