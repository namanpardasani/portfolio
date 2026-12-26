// Dev helper: node scripts/shots.mjs <outDir> [url]. Screenshots plus basic checks, in parallel.
import { chromium } from 'playwright-core';
const [out, url = 'http://localhost:4321/'] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'msedge' });
const views = {
  desktop: { width: 1440, height: 900 }, laptop: { width: 1280, height: 680 }, tablet: { width: 820, height: 1180 },
  mobile: { width: 390, height: 844 }, small: { width: 360, height: 640 },
};
await Promise.all([
  ...Object.entries(views).map(async ([name, viewport]) => {
    const page = await browser.newPage({ viewport, deviceScaleFactor: name === 'mobile' ? 2 : 1 });
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
    await page.goto(url, { waitUntil: 'load' });
    const bootShown = await page.locator('#boot').isVisible();
    await page.waitForTimeout(2200);
    const bootGone = !(await page.locator('#boot').isVisible());
    await page.screenshot({ path: `${out}/${name}.png` });
    if (name === 'desktop') {
      const b = await page.locator('#portrait').boundingBox();
      await page.mouse.move(b.x + b.width * 0.3, b.y + b.height * 0.5, { steps: 5 });
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${out}/hover.png` });
    }
    if (name === 'desktop' || name === 'mobile') {
      await page.locator('#portrait').click({ position: { x: 120, y: 90 } });
      const states = [];
      for (const [ms, tag] of [[300, 'crash'], [1300, 'replay'], [1300, 'done']]) {
        await page.waitForTimeout(ms);
        states.push(await page.locator('#crash-status').textContent());
        await page.screenshot({ path: `${out}/${name}-${tag}.png` });
      }
      console.log(name, 'crash:', states.join(' | '));
    }
    if (name === 'desktop' || name === 'mobile') await page.screenshot({ path: `${out}/${name}-full.png`, fullPage: true });
    const info = await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth - innerWidth, h1: document.querySelector('h1').innerText, hero: document.querySelector('.hero').offsetHeight, clock: document.getElementById('clock').textContent }));
    await page.reload();
    const bootAgain = await page.locator('#boot').isVisible();
    console.log(name, JSON.stringify({ bootShown, bootGone, bootAgain, ...info, errors }));
  }),
  (async () => {
    const page = await browser.newPage({ viewport: views.desktop, reducedMotion: 'reduce' });
    await page.goto(url);
    await page.waitForTimeout(1000);
    const snap = () => page.evaluate(() => document.getElementById('portrait').toDataURL());
    const a = await snap(); await page.waitForTimeout(400);
    console.log('reduced motion', JSON.stringify({ boot: await page.locator('#boot').isVisible(), still: a === (await snap()), drawn: a.length > 20000 }));
  })(),
]);
await browser.close();
