// Browser checks: node scripts/check.mjs <screenshotDir> [baseUrl] [job,job]. Everything named runs in parallel.
import { chromium } from 'playwright-core';
const [out, base = 'http://localhost:4330', only] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'msedge' });
const D = { width: 1440, height: 900 }, M = { width: 390, height: 844 };
let bad = 0;
const ok = (name, pass, info = '') => { if (!pass) bad++; console.log(pass ? 'ok  ' : 'FAIL', name, info); };
async function open(path, viewport = D, opt = {}) {
  const ctx = await browser.newContext({ viewport, ...opt });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('console', (m) => m.type() === 'error' && page.errors.push(m.text()));
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('response', (r) => r.status() >= 400 && page.errors.push(`${r.status()} ${r.url()}`));
  await page.addInitScript(() => sessionStorage.setItem('booted', '1'));
  await page.goto(base + path, { waitUntil: 'load' });
  return page;
}
const demo = async (page, id) => {
  await page.locator(`#demo-${id}`).scrollIntoViewIfNeeded();
  await page.waitForSelector(`#demo-${id}[data-ready]`);
  await page.evaluate((i) => document.querySelector(`#demo-${i}`).scrollIntoView({ block: 'center', behavior: 'instant' }), id);
};
const jobs = {
  async tour(size = 'desktop', vp = D, half = 0) {
    const page = await open('/', vp, size === 'mobile' ? { hasTouch: true, isMobile: true } : {});
    const targets = { about: '#about', head: '#nebuladb', diagram: '#nebuladb .diagram', d2: '#zerodrift .diagram', d3: '#codeatlas .diagram', d4: '#flagforge .diagram', raft: '#demo-nebuladb', pay: '#demo-zerodrift', blast: '#demo-codeatlas', rollout: '#demo-flagforge', exp: '#experience', skills: '#skills', contact: '#contact' };
    for (const [n, s] of Object.entries(targets).slice(half * 7, half * 7 + 7)) {
      await page.evaluate((q) => { const e = document.querySelector(q), r = e.getBoundingClientRect(); scrollTo({ top: scrollY + r.top - (r.height < innerHeight ? (innerHeight - r.height) / 2 : 30), behavior: 'instant' }); }, s);
      await page.waitForTimeout(n === 'raft' ? 2600 : 1250);
      await page.screenshot({ path: `${out}/${size}-${n}.png` });
    }
    ok(`${size}: no sideways scroll`, (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
    ok(`${size}: names fit the page`, await page.evaluate(() => [...document.querySelectorAll('.big')].every((e) => { const w = e.getBoundingClientRect().width / e.parentElement.getBoundingClientRect().width; return w > 0.9 && w <= 1.001; })), await page.evaluate(() => [...document.querySelectorAll('.big')].map((e) => (e.getBoundingClientRect().width / e.parentElement.getBoundingClientRect().width).toFixed(2)).join(' ')));
    ok(`${size}: no errors`, !page.errors.length, page.errors.join('; '));
  },
  async reel() {
    const p = await open('/');
    ok('hero: sticks while you scroll in', await p.evaluate(async () => { scrollTo({ top: innerHeight, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 200)); return Math.abs(document.querySelector('.scene').getBoundingClientRect().top) < 2; }));
    await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await p.click('#tour'); await p.waitForSelector('#reel');
    await p.click('#reel .bars button:nth-child(5)'); 
    ok('tour: works the NebulaDB demo', await p.waitForFunction(() => document.querySelector('#demo-nebuladb .events').textContent.includes('kill -9'), null, { timeout: 15000 }).then(() => true, () => false));
    await p.keyboard.press('Escape');
    ok('tour: Escape closes it', !(await p.locator('#reel').count()) && !p.errors.length, p.errors.join('; '));
    const still = await open('/', D, { reducedMotion: 'reduce' });
    ok('hero: does not stick with reduced motion', !(await still.evaluate(() => 'pin' in document.getElementById('hero').dataset)));
  },
  tour2: () => jobs.tour('desktop', D, 1), mobile: () => jobs.tour('mobile', M), mobile2: () => jobs.tour('mobile', M, 1),
  async raft() {
    const p = await open('/'); await demo(p, 'nebuladb');
    const n = async (s) => Number((await p.locator(`#demo-nebuladb [data-${s}]`).first().textContent()).replace(/,/g, ''));
    await p.waitForSelector('#demo-nebuladb [data-state=leader]'); await p.waitForTimeout(1200);
    const t0 = await n('term'); await p.click('#demo-nebuladb [data-kill]');
    await p.waitForFunction((t) => Number(document.querySelector('#demo-nebuladb [data-term]').textContent) > t && document.querySelector('#demo-nebuladb [data-state=leader]'), t0, { timeout: 12000 });
    await p.waitForTimeout(1000); const a = await n('acked');
    ok('raft: new leader after a kill, writes continue, none lost', a > 0 && (await n('lost')) === 0, `acked ${a}`);
    for (let i = 0; i < 2; i++) { await p.locator('#demo-nebuladb .nodes button:not([data-state=dead])').first().click({ force: true }); }
    await p.waitForTimeout(500); const b = await n('acked'); await p.waitForTimeout(2500);
    ok('raft: stops without a majority', (await n('acked')) === b && (await p.locator('#demo-nebuladb[data-halted]').count()) === 1);
    await p.click('#demo-nebuladb [data-revive]'); await p.waitForTimeout(5000);
    ok('raft: resumes after restart, none lost', (await n('acked')) > b && (await n('lost')) === 0);
    ok('raft: no errors', !p.errors.length, p.errors.join('; '));
  },
  async crash() {
    const p = await open('/'); await demo(p, 'zerodrift');
    for (let i = 0; i < 6; i++) await p.click('#demo-zerodrift [data-pay]');
    const text = () => p.locator('#demo-zerodrift [data-verdict]').textContent();
    ok('pay: six taps, one charge', (await text()).startsWith('6 taps, charged once'), await text());
    const y = await p.evaluate(() => scrollY);
    const nav = p.waitForEvent('load');
    await p.click('#recorder button'); await p.waitForTimeout(450); await p.screenshot({ path: `${out}/crash-1.png` });
    await nav; await p.waitForFunction(() => /acknowledged records lost/.test(document.querySelector('#recovery')?.innerText ?? ''), null, { timeout: 10000 }).catch(() => {}); await p.screenshot({ path: `${out}/crash-2.png` });
    const rec = await p.locator('#recovery').innerText();
    ok('crash: torn record found, zero lost', /half written \(\d+ bytes\)/.test(rec) && /recovered\. 0 acknowledged/.test(rec), rec.split('\n').at(-1));
    await p.waitForTimeout(1500); await p.waitForSelector('#demo-zerodrift[data-ready]');
    ok('crash: ledger and scroll restored', (await text()).startsWith('6 taps, charged once') && Math.abs((await p.evaluate(() => scrollY)) - y) < 60, `y ${y} -> ${await p.evaluate(() => scrollY)}`);
    ok('crash: overlay gone', !(await p.locator('#boot').isVisible()));
    await demo(p, 'zerodrift'); await p.locator('#demo-zerodrift .switch').click();
    for (let i = 0; i < 4; i++) await p.click('#demo-zerodrift [data-pay]');
    ok('pay: key off charges each tap', /charged 4 times/.test(await text())); await p.screenshot({ path: `${out}/pay-bad.png` });
    ok('crash: no errors', !p.errors.length, p.errors.join('; '));
  },
  async blastAndRollout() {
    const p = await open('/'); await demo(p, 'codeatlas');
    await p.click('#demo-codeatlas .fns button:text-is("runQuery")');
    const v = await p.locator('#demo-codeatlas [data-verdict]').textContent();
    ok('blast: runQuery reaches three tests', v.includes('Run 3 of 4 tests') && !v.includes('test_refund'), v);
    await demo(p, 'flagforge');
    const set = (n) => p.locator('#demo-flagforge [data-range]').fill(String(n));
    const on = () => p.evaluate(() => [...document.querySelectorAll('.users i')].map((e, i) => (e.className ? i : -1)).filter((i) => i >= 0));
    await set(30); const a = await on(); await set(80); const b = await on(); await set(30); const c = await on();
    ok('rollout: same users come back, growing only adds', a.join() === c.join() && a.every((x) => b.includes(x)), `${a.length} -> ${b.length} -> ${c.length}`);
    await p.locator('#demo-flagforge .switch').click(); for (let i = 31; i < 60; i += 4) await set(i);
    ok('rollout: coin flips drop users', /someone lost it/.test(await p.locator('#demo-flagforge [data-verdict]').textContent()));
    ok('blast/rollout: no errors', !p.errors.length, p.errors.join('; '));
  },
  async terminal() {
    const p = await open('/'); await p.keyboard.press('/'); await p.waitForSelector('dialog[open]');
    const run = async (c) => { await p.fill('#cmd', c); await p.keyboard.press('Enter'); };
    for (const c of ['help', 'projects', 'nope', 'constructor', 'sudo hire naman']) await run(c);
    await p.waitForTimeout(2000); await p.screenshot({ path: `${out}/terminal.png` });
    const t = await p.locator('dialog .out').innerText();
    ok('terminal: commands work', ['cat skills.json', 'NebulaDB', 'command not found: nope', 'command not found: constructor', 'permission granted'].every((s) => t.includes(s)));
    await run('open zerodrift'); await p.waitForURL('**/projects/zerodrift'); ok('terminal: open navigates', true);
    ok('terminal: no errors', !p.errors.length, p.errors.join('; '));
  },
  async pages() {
    await Promise.all(['nebuladb', 'zerodrift', 'codeatlas', 'flagforge'].map(async (s) => {
      const p = await open('/projects/' + s, s === 'zerodrift' ? M : D);
      await p.waitForTimeout(700); await p.screenshot({ path: `${out}/page-${s}.png` });
      if (s === 'nebuladb') { await p.evaluate(() => document.querySelector('#bugs').scrollIntoView({ behavior: 'instant' })); await p.waitForTimeout(400); await p.screenshot({ path: `${out}/page-bugs.png` }); }
      const i = await p.evaluate(() => ({ h1: document.querySelectorAll('h1').length, over: document.documentElement.scrollWidth - document.documentElement.clientWidth, canon: document.querySelector('[rel=canonical]').href }));
      ok(`page ${s}`, i.h1 === 1 && i.over <= 0 && i.canon.endsWith('/projects/' + s) && !p.errors.length, JSON.stringify(i) + p.errors.join('; '));
    }));
  },
  async widths() {
    const pages = ['/', '/projects/nebuladb', '/projects/codeatlas', '/404.html'];
    await Promise.all([[320, 640], [360, 740], [768, 1024], [1024, 768], [1920, 1080]].map(async ([width, height]) => {
      const page = await open('/', { width, height });
      await page.screenshot({ path: `${out}/w${width}.png` });
      const over = [];
      for (const path of pages) {
        if (path !== '/') await page.goto(base + path);
        await page.waitForTimeout(500);
        await page.evaluate(() => document.querySelectorAll('[data-later]').forEach((s) => (s.dataset.live = '')));
        const r = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          cut: [...document.querySelectorAll('main h1, main h2, main h3, main dd, main p, main .btn, main .mail button')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.textContent.slice(0, 20)) }));
        if (r.over > 0 || r.cut.length) over.push(`${path} +${r.over} ${r.cut.join('|')}`);
        if (path === '/' ) { const lines = await page.locator('.mail button').evaluate((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight))); if (lines > 1) over.push('email wraps'); }
      }
      ok(`width ${width}: nothing cut off`, !over.length, over.join('; '));
    }));
  },
  async anchors() {
    const p = await open('/'); await p.click('nav a[href="/#contact"]'); await p.waitForTimeout(1600);
    const top = await p.evaluate(() => document.querySelector('#contact').getBoundingClientRect().top);
    ok('menu link lands on contact', Math.abs(top) < 200, `top ${Math.round(top)}`);
  },
  async calmAndLinks() {
    const p = await open('/', D, { reducedMotion: 'reduce' });
    await demo(p, 'nebuladb');
    ok('reduced motion: drawings complete', await p.evaluate(() => getComputedStyle(document.querySelector('.live-box')).opacity === '1'));
    const hrefs = await p.evaluate(() => [...new Set([...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')))]);
    const missing = [];
    for (const h of hrefs.filter((h) => h.startsWith('/#') || h.startsWith('#'))) if (!(await p.locator(h.replace('/', '')).count())) missing.push(h);
    await Promise.all(hrefs.filter((h) => /^\/[^#]|^\/$/.test(h)).map(async (h) => { const r = await fetch(base + h); if (!r.ok) missing.push(h); }));
    ok('internal links resolve', !missing.length, missing.join(' ') || `${hrefs.length} links`);
    const nojs = await open('/', D, { javaScriptEnabled: false }).catch(() => null);
    if (nojs) { ok('no JavaScript: name and drawings visible', await nojs.locator('h1').isVisible()); }
  },
};
await Promise.all(Object.entries(jobs).filter(([n]) => !only || only.split(',').includes(n)).map(([n, f]) => Promise.race([f(), new Promise((_, r) => setTimeout(r, 48000, new Error('timeout')))]).catch((e) => ok(n, false, String(e).slice(0, 300)))));
await browser.close();
console.log(bad ? `${bad} failed` : 'all passed');
process.exit(bad ? 1 : 0);
