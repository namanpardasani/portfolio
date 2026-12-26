/**
 * The site plays itself: it scrolls through each chapter and works the demos.
 * Scrolling, touching the page or pressing Escape hands control back.
 */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q);
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

interface Chapter { name: string; at: string; /** Extra time spent here, in ms. */ hold: number; /** Scroll time in ms. */ go?: number; act?: (live: () => boolean) => Promise<void> }
const tap = async (q: string, times: number, gap: number, live: () => boolean) => {
  for (let i = 0; i < times && live(); i++) { $(q)?.click(); await wait(gap); }
};
const project = (slug: string, name: string, act: Chapter['act']): Chapter[] => [
  { name, at: `#${slug}`, hold: 1900 },
  { name: `${name}, inside`, at: `#${slug} .diagram`, hold: 2600 },
  { name: `${name}, live`, at: innerWidth > 900 ? `#demo-${slug}` : `#demo-${slug} .stage`, hold: 5200, act },
];
const chapters: Chapter[] = [
  { name: 'Hello', at: '.hero', hold: 2200 },
  { name: 'What I do', at: '#about', hold: 2800, go: 3600 },
  ...project('nebuladb', 'NebulaDB', async (live) => { await wait(1500); while (live() && !$('#demo-nebuladb [data-state=leader]')) await wait(100); await tap('#demo-nebuladb [data-kill]', 1, 0, live); }),
  ...project('zerodrift', 'Zerodrift', async (live) => { await wait(600); await tap('#demo-zerodrift [data-pay]', 9, 260, live); }),
  ...project('codeatlas', 'CodeAtlas', async (live) => {
    for (const name of ['hashToken', 'runQuery', 'roundMoney']) { await wait(1200); if (live()) [...document.querySelectorAll<HTMLElement>('#demo-codeatlas .fns button')].find((b) => b.textContent === name)?.click(); }
  }),
  ...project('flagforge', 'FlagForge', async (live) => {
    const r = $<HTMLInputElement>('#demo-flagforge [data-range]')!;
    for (let i = 0; i <= 90 && live(); i++) { r.value = String(Math.round(20 + 65 * Math.sin((i / 90) * Math.PI))); r.dispatchEvent(new Event('input')); await wait(38); }
  }),
  { name: 'Experience', at: '#experience', hold: 2800 },
  { name: 'Skills', at: '#skills', hold: 2200 },
  { name: 'Say hello', at: '#contact', hold: 4200 },
];

let run = 0; // changes whenever the tour jumps or stops, so older steps give up
let now = 0, paused = false, bar: HTMLElement | null = null;

const target = (c: Chapter) => {
  if (c.at === '.hero') return 0;
  const b = $(c.at)!.getBoundingClientRect(), top = scrollY + b.top;
  return Math.min(document.documentElement.scrollHeight - innerHeight, b.height < innerHeight - 120 ? top - (innerHeight - b.height) / 2 : top - 20);
};
async function glide(c: Chapter, mine: number) {
  const from = scrollY, ms = calm ? 0 : c.go ?? 1500;
  if (!ms) { scrollTo({ top: target(c), behavior: 'instant' }); return; }
  let t0 = performance.now(), before = t0;
  await new Promise<void>((done) => {
    const step = (t: number) => {
      if (mine !== run) return done();
      if (paused) t0 += t - before;
      before = t;
      const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      scrollTo({ top: from + (target(c) - from) * e, behavior: 'instant' });
      if (k < 1) requestAnimationFrame(step); else done();
    };
    requestAnimationFrame(step);
  });
}
async function play(from: number) {
  const mine = ++run;
  for (now = from; now < chapters.length; now++) {
    const c = chapters[now]!;
    label(c);
    await glide(c, mine);
    if (mine !== run) return;
    void c.act?.(() => mine === run && !paused);
    let left = c.hold, t = performance.now();
    while (left > 0) {
      await wait(50);
      if (mine !== run) return;
      const n = performance.now();
      if (!paused) left -= n - t;
      t = n;
      fill(now, 1 - Math.max(0, left) / c.hold);
    }
  }
  stop();
}
const fill = (i: number, k: number) => bar?.querySelectorAll<HTMLElement>('.bars i').forEach((el, n) => el.style.setProperty('--k', n < i ? '1' : n === i ? k.toFixed(3) : '0'));
function label(c: Chapter) {
  fill(now, 0);
  const p = bar!.querySelector('p')!;
  p.innerHTML = '<span></span><b></b>';
  p.firstElementChild!.textContent = `${String(now + 1).padStart(2, '0')}/${chapters.length}`;
  p.lastElementChild!.textContent = c.name;
}
function pause(on = !paused) {
  paused = on;
  const b = bar?.querySelector<HTMLElement>('[data-pause]');
  if (b) b.textContent = on ? 'Play' : 'Pause';
}
export function stop() {
  run++;
  bar?.remove();
  bar = null;
  document.documentElement.classList.remove('touring');
  removeEventListener('wheel', stop); removeEventListener('keydown', keys); removeEventListener('touchmove', stop);
}
function keys(e: KeyboardEvent) {
  if (['Escape', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key)) stop();
}
export function start() {
  if (bar) return;
  paused = false;
  bar = document.createElement('div');
  bar.id = 'reel';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Tour');
  bar.innerHTML = `<div class="bars"></div><div class="row"><button type="button" data-pause>Pause</button><button type="button" data-next>Next</button><p aria-live="polite"></p><button type="button" data-stop>Close</button></div>`;
  chapters.forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', c.name);
    b.innerHTML = '<i></i>';
    b.onclick = () => { pause(false); void play(i); };
    bar!.firstElementChild!.append(b);
  });
  bar.querySelector<HTMLElement>('[data-pause]')!.onclick = () => pause();
  bar.querySelector<HTMLElement>('[data-next]')!.onclick = () => { pause(false); if (now + 1 < chapters.length) void play(now + 1); else stop(); };
  bar.querySelector<HTMLElement>('[data-stop]')!.onclick = stop;
  document.body.append(bar);
  document.documentElement.classList.add('touring');
  addEventListener('wheel', stop, { passive: true }); addEventListener('touchmove', stop, { passive: true }); addEventListener('keydown', keys);
  void play(0);
}
