// Full-page screenshots of the home page and one project page: node scripts/shots.mjs <dir> [baseUrl]
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
const [out, base = 'http://localhost:4330'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge' });
await Promise.all([['home', '/'], ['project', '/projects/nebuladb']].flatMap(([n, path]) => [1440, 390].map(async (w) => {
  const page = await browser.newPage({ viewport: { width: w, height: w === 390 ? 844 : 900 } });
  await page.addInitScript(() => sessionStorage.setItem('booted', '1'));
  await page.goto(base + path);
  // Scroll through once so every drawing, demo and counter reaches its finished state.
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight * 0.7) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 90)); } });
  await page.waitForTimeout(1300);
  await page.addStyleTag({ content: '#recorder{display:none!important}' });
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/${n}-${w}.png`, fullPage: true });
})));
await browser.close();
