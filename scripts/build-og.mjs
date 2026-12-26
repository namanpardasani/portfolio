// Makes public/og.png (the link preview image) from the running site. Run: npm run dev, then npm run og
import { chromium } from 'playwright-core';
const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.addInitScript(() => sessionStorage.setItem('booted', '1'));
await page.goto(process.argv[2] ?? 'http://localhost:4321/');
await page.addStyleTag({ content: `header, .strip, .actions, .crash, .role, .float, #recorder { display: none !important }
  .scene { min-height: 630px !important; grid-template-rows: 1fr !important } #portrait { height: 100% !important } .copy { padding-bottom: 44px !important }
  h1 { font-size: 172px !important } .ghost { font-size: 130px !important } .tagline { font-size: 42px !important }` });
await page.waitForTimeout(3500);
await page.screenshot({ path: 'public/og.png' });
await browser.close();
