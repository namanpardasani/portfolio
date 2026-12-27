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
  await page.goto(base + path, { waitUntil: 'load' });
  return page;
}
const demo = async (page, id) => {
  await page.locator(`#demo-${id}`).scrollIntoViewIfNeeded();
  await page.waitForSelector(`#demo-${id}[data-ready]`);
  await page.evaluate((i) => document.querySelector(`#demo-${i}`).scrollIntoView({ block: 'center', behavior: 'instant' }), id);
};
const GMAIL = 'https://mail.google.com/mail/?view=cm&fs=1&to=pardasaninaman@gmail.com';
const jobs = {
  async home(size = 'desktop', vp = D) {
    const page = await open('/', vp, size === 'phone' ? { hasTouch: true, isMobile: true } : {});
    ok(`${size}: hero is one screen`, Math.abs((await page.evaluate(() => document.querySelector('#hero').offsetHeight)) - vp.height) < 2);
    for (const id of ['about', 'codeatlas', 'flagforge', 'zerodrift', 'nebuladb', 'experience', 'skills', 'contact']) {
      await page.evaluate((q) => { const e = document.getElementById(q), r = e.getBoundingClientRect(); scrollTo({ top: scrollY + r.top - (r.height < innerHeight ? (innerHeight - r.height) / 2 : 0), behavior: 'instant' }); }, id);
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${out}/${size}-${id}.png` });
    }
    for (let y = 0; y < await page.evaluate(() => document.documentElement.scrollHeight); y += vp.height * 0.6) { await page.evaluate((t) => scrollTo({ top: t, behavior: 'instant' }), y); await page.waitForTimeout(90); }
    await page.waitForTimeout(1500);
    const r = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - document.documentElement.clientWidth, tall: [...document.querySelectorAll('article.card')].filter((c) => c.offsetHeight > innerHeight).map((c) => c.id), hidden: document.querySelectorAll('.wait').length, masks: document.querySelectorAll('.mask').length,
      order: [...document.querySelectorAll('article.card')].map((c) => c.id).join(), gone: ['recorder', 'crash', 'boot', 'pulse-ms'].filter((q) => document.getElementById(q)).concat([...document.querySelectorAll('[data-select], .sel')].map(() => 'selection box')), text: document.body.innerText }));
    ok(`${size}: no sideways scroll`, r.over <= 0);
    if (size === 'desktop') ok('desktop: every project card fits one screen', !r.tall.length, r.tall.join()); // on phones the picture makes them a little taller
    ok(`${size}: everything revealed, headings back to plain text`, !r.hidden && !r.masks, `${r.hidden} hidden, ${r.masks} masks`);
    ok(`${size}: project order`, r.order === 'codeatlas,flagforge,zerodrift,nebuladb', r.order);
    ok(`${size}: removed things are gone`, !r.gone.length && !/\bkill|ms per frame|SDE|log \d/i.test(r.text), r.gone.join() + (r.text.match(/.*(\bkill|ms per frame|SDE|log \d).*/i)?.[0] ?? ''));
    ok(`${size}: no errors`, !page.errors.length, page.errors.join('; '));
  },
  phone: () => jobs.home('phone', M),
  async email() {
    const p = await open('/', D, { permissions: ['clipboard-read', 'clipboard-write'] });
    await p.context().route('https://mail.google.com/**', (r) => r.fulfill({ body: 'gmail' }));
    ok('email: no mailto anywhere', !(await p.locator('a[href^=mailto]').count()));
    const links = p.locator('main a[href*="mail.google"]'), n = await links.count();
    for (let i = 0; i < n; i++) { const [pop] = await Promise.all([p.waitForEvent('popup'), links.nth(i).click()]); ok(`email: link ${i + 1} of ${n} opens Gmail in a new tab`, pop.url() === GMAIL, pop.url()); await pop.close(); }
    const copies = p.locator('main [data-copy]');
    for (let i = 0; i < await copies.count(); i++) {
      await p.evaluate(() => navigator.clipboard.writeText('x')); await copies.nth(i).click();
      const label = await p.waitForFunction((k) => { const t = document.querySelectorAll('main [data-copy]')[k].textContent; return t.startsWith('Copied') && t; }, i, { timeout: 3000 }).then((h) => h.jsonValue(), () => '');
      ok(`copy button ${i + 1}`, (await p.evaluate(() => navigator.clipboard.readText())) === 'pardasaninaman@gmail.com' && label === 'Copied ✓', label);
    }
    await p.waitForTimeout(2400); ok('copy buttons go back to normal', (await copies.allTextContents()).every((t) => t === 'Copy email'));
  },
  async phoneEmail() {
    const p = await open('/', M, { hasTouch: true, isMobile: true });
    await p.evaluate(() => { window.went = []; addEventListener('click', (e) => { const a = e.target.closest('a'); if (a) { window.went.push(a.href + '|' + a.target); e.preventDefault(); } }); });
    const links = await p.locator('main a[href*="mail.google"]').elementHandles();
    for (const l of links) await l.tap();
    const went = await p.evaluate(() => window.went);
    ok('phone email: every link opens the mail app', links.length > 0 && went.length === links.length && went.every((w) => w === 'mailto:pardasaninaman@gmail.com|'), went.join(' '));
    ok('phone email: no errors', !p.errors.length, p.errors.join('; '));
  },
  async links() {
    // Every link and button on the home page: click it and see where it goes. Other sites are stubbed.
    const p = await open('/', D); const ctx = p.context();
    await ctx.route((u) => !u.href.startsWith(base), (r) => r.fulfill({ body: 'ok' }));
    const all = await p.evaluate(() => [...document.querySelectorAll('header a, main a, footer a')].map((a, i) => { a.dataset.i = i; return { i, href: a.getAttribute('href'), blank: a.target === '_blank', dl: a.hasAttribute('download'), text: (a.getAttribute('aria-label') || a.textContent).trim().slice(0, 40) }; }));
    const bad = [];
    p.setDefaultTimeout(4000);
    for (const a of all) try {
      const l = p.locator(`[data-i="${a.i}"]`), out = /^https?:/.test(a.href);
      if (out && !a.blank) bad.push(`${a.text}: leaves the site in the same tab`);
      if (a.dl) { // automated Edge stops answering after a download, so each gets its own page
        const q = await open('/'), [d] = await Promise.all([q.waitForEvent('download'), q.locator('main a[download]').nth(all.filter((b) => b.dl && b.i < a.i).length).click({ noWaitAfter: true })]);
        if (d.suggestedFilename() !== 'Naman_Pardasani_Resume.pdf') bad.push(a.text);
      }
      else if (a.blank) { const pop = await Promise.all([ctx.waitForEvent('page', { timeout: 5000 }), l.click()]).then(([x]) => x, () => null); if (!pop) bad.push(`${a.text}: did not open`); else await pop.close(); }
      else if (a.href.startsWith('/#')) { await l.click(); await p.waitForTimeout(80); if (!p.url().endsWith(a.href)) bad.push(`${a.text}: ${p.url()}`); }
    } catch (e) { bad.push(`${a.text}: ${String(e).slice(0, 260)}`); }
    ok('links: every one opens what it says', !bad.length, bad.join('; ') || `${all.length} links`);
  },
  async cards() {
    const p = await open('/'), bad = [];
    const inner = await p.evaluate(() => [...new Set([...document.querySelectorAll('main a[href^="/projects"]')].map((a) => a.getAttribute('href')))]);
    for (const h of inner) {
      await p.goto(base + '/'); await p.locator(`a[href="${h}"]`).first().click(); await p.waitForURL('**' + h);
      if (h.endsWith('#demo')) { await p.waitForSelector('[data-ready]'); await p.waitForTimeout(700); const top = await p.evaluate(() => document.querySelector('#demo').getBoundingClientRect().top); if (Math.abs(top) > 260) bad.push(`${h} lands ${Math.round(top)}px off`); }
    }
    await p.goto(base + '/projects/codeatlas'); await p.click('text=All projects'); await p.waitForURL('**/#projects');
    ok('links: cards open their pages and demos', !bad.length, bad.join('; ') || `${inner.length} pages`);
  },
  async tour() {
    const p = await open('/'); await p.click('#tour'); await p.waitForSelector('#reel');
    await p.click('#reel .bars button:nth-child(3)');
    ok('tour: goes to a project', await p.waitForFunction(() => Math.abs(document.querySelector('#codeatlas').getBoundingClientRect().top) < 300, null, { timeout: 5000 }).then(() => true, () => false));
    await p.keyboard.press('Escape'); ok('tour: Escape closes it', !(await p.locator('#reel').count()) && !p.errors.length, p.errors.join('; '));
  },
  async still() {
    // The face must not move by itself, and the cursor only changes it close by.
    const p = await open('/'); await p.waitForTimeout(3000);
    const grab = () => p.evaluate(() => { const c = document.getElementById('portrait'), g = c.getContext('2d'), k = c.width / c.clientWidth, a = (x, y) => [...g.getImageData(x * k, y * k, 160, 160).data].join().length + ':' + [...g.getImageData(x * k, y * k, 160, 160).data].reduce((s, v, i) => (s * 31 + v * (i % 97)) | 0, 7); return { visor: a(860, 330), chin: a(900, 560) }; });
    for (let k = 0, was = ''; k < 12; k++) { const now = JSON.stringify(await grab()); if (now === was) break; was = now; await p.waitForTimeout(900); }
    const a = await grab(); await p.waitForTimeout(1500); const b = await grab();
    ok('hero: the face holds still', a.visor === b.visor && a.chin === b.chin);
    await p.mouse.move(960, 620); await p.waitForTimeout(900); const c = await grab();
    ok('hero: letters react only near the cursor', c.chin !== b.chin && c.visor === b.visor);
    await p.evaluate(() => scrollTo({ top: innerHeight, behavior: 'instant' }));
    ok('hero: scrolling goes straight to About', Math.abs(await p.evaluate(() => document.querySelector('#about').getBoundingClientRect().top)) < 2);
  },
  async raft() {
    const p = await open('/projects/nebuladb'); await demo(p, 'nebuladb');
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
  async pay() {
    const p = await open('/projects/zerodrift'); await demo(p, 'zerodrift');
    const text = () => p.locator('#demo-zerodrift [data-verdict]').textContent();
    for (let i = 0; i < 6; i++) await p.click('#demo-zerodrift [data-pay]');
    ok('pay: six taps, one charge', (await text()).startsWith('6 taps, charged once'), await text());
    await p.locator('#demo-zerodrift .switch').click(); for (let i = 0; i < 4; i++) await p.click('#demo-zerodrift [data-pay]');
    ok('pay: key off charges each tap', /charged 4 times/.test(await text())); ok('pay: no errors', !p.errors.length, p.errors.join('; '));
  },
  async blastAndRollout() {
    const p = await open('/projects/codeatlas'); await demo(p, 'codeatlas');
    await p.click('#demo-codeatlas .fns button:text-is("runQuery")');
    const v = await p.locator('#demo-codeatlas [data-verdict]').textContent();
    ok('blast: runQuery reaches three tests', v.includes('Run 3 of 4 tests') && !v.includes('test_refund'), v);
    await p.goto(base + '/projects/flagforge'); await demo(p, 'flagforge');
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
    ok('terminal: commands work', ['cat skills.json', 'NebulaDB', 'command not found: nope', 'command not found: constructor', 'permission granted', 'CodeAtlas'].every((s) => t.includes(s)));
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
        const r = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          cut: [...document.querySelectorAll('main h1, main h2, main h3, main dd, main p, main .btn, main .mail a')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.textContent.slice(0, 20)) }));
        if (r.over > 0 || r.cut.length) over.push(`${path} +${r.over} ${r.cut.join('|')}`);
        if (path === '/' ) { const lines = await page.locator('.mail a').evaluate((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight))); if (lines > 1) over.push('email wraps'); }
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
    const p = await open('/projects/nebuladb', D, { reducedMotion: 'reduce' });
    await demo(p, 'nebuladb');
    ok('reduced motion: drawings complete', await p.evaluate(() => getComputedStyle(document.querySelector('.live-box')).opacity === '1'));
    const hrefs = await p.evaluate(() => [...new Set([...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')))]);
    const missing = [];
    for (const h of hrefs.filter((h) => h.startsWith('/#') || h.startsWith('#'))) if (!(await p.locator(h.replace('/', '')).count()) && !(await fetch(base + '/').then((r) => r.text())).includes(`id="${h.replace('/#', '')}"`)) missing.push(h);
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
