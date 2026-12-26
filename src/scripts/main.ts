import { wal, type Rec } from './wal';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

/* ---- Recovery: this page was killed a moment ago ---- */
interface Death { at: number; y: number }
const death = (() => { try { return JSON.parse(sessionStorage.getItem('killed') ?? 'null') as Death | null; } catch { return null; } })();
if (death) {
  sessionStorage.removeItem('killed');
  const out = document.getElementById('recovery')!;
  // Compared with what the dead page had acknowledged. This number is measured, not written.
  const lost = Math.max(0, death.at - wal.seq);
  const lines = [
    `process died at record ${death.at}`,
    `reading write-ahead log: ${wal.records.length} records, every checksum verified`,
    wal.torn ? `last record was half written (${wal.torn} bytes): discarded` : 'log ends cleanly',
    ...wal.records.slice(-4).map((r) => `replay ${String(r.seq).padStart(4, '0')} ${r.key}`),
    `recovered. ${lost} acknowledged records lost.`,
  ];
  const back = () => { scrollTo({ top: death.y, behavior: 'instant' }); };
  back();
  lines.forEach((l, i) => setTimeout(() => {
    const p = document.createElement('p');
    p.textContent = l;
    if (i === lines.length - 1) p.className = 'done';
    out.append(p);
  }, calm ? 0 : i * 130));
  setTimeout(() => { back(); root.classList.replace('recovering', 'booted'); }, calm ? 900 : lines.length * 130 + 900);
}

/* ---- Recorder: the live tail of the log, and the button that kills the page ---- */
const bar = document.getElementById('recorder')!;
const tail = bar.querySelector('output')!;
const show = (r?: Rec) => { tail.textContent = r ? `log ${String(r.seq).padStart(4, '0')}  ${r.key}` : 'log empty'; };
show(wal.records.at(-1));
wal.onAppend((r) => { show(r); if (!calm) tail.animate([{ color: '#ffb454' }, {}], 700); });
const kill = async (x?: number, y?: number) => {
  wal.set('page.scroll', Math.round(scrollY));
  wal.tear();
  try { sessionStorage.setItem('killed', JSON.stringify({ at: wal.seq, y: scrollY })); } catch { /* private mode: plain reload */ }
  if (!calm) await (await import('./shatter')).default(x ?? innerWidth / 2, y ?? innerHeight / 2);
  location.reload();
};
bar.querySelector('button')!.addEventListener('click', (e) => kill(e.clientX, e.clientY));
document.addEventListener('site:kill', () => kill());

const sections = [...document.querySelectorAll<HTMLElement>('main section[id]')];
let where = '';
/* ---- One scroll handler drives every drawing ---- */
const scrubs = [...document.querySelectorAll<HTMLElement>('[data-scrub]')];
let queued = false;
function scrub() {
  queued = false;
  const vh = innerHeight;
  bar.toggleAttribute('data-on', scrollY > vh * 0.5);
  if (!calm) for (const el of scrubs) {
    if (el.closest('[data-later]:not([data-live])')) continue; // not laid out yet
    const b = el.getBoundingClientRect();
    if (b.bottom < -vh || b.top > vh * 2) continue;
    const p = Math.min(1, Math.max(0, (vh * 0.92 - b.top) / (b.height * 0.75 + vh * 0.22)));
    if (p > Number(el.style.getPropertyValue('--p') || 0) || !el.style.getPropertyValue('--p')) el.style.setProperty('--p', p.toFixed(4)); // a drawing never undraws
  }
}
const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(scrub); } };
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
/* Lay out the sections below the fold one per idle moment. All at once when the visitor is headed there. */
const later = [...document.querySelectorAll<HTMLElement>('main section[data-later]')];
const idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 60));
const live = () => { const s = later.shift(); if (!s) return; s.dataset.live = ''; if (scrollY) onScroll(); setTimeout(() => idle(live), 60); };
const liveNow = () => { later.splice(0).forEach((s) => (s.dataset.live = '')); if (scrollY) onScroll(); };
if (death || location.hash || scrollY > 50) liveNow(); else idle(live);
document.addEventListener('click', (e) => { if ((e.target as Element).closest?.('a[href*="#"]')) liveNow(); }, true);
if (scrollY || !document.querySelector('.hero')) onScroll();
const reading = new IntersectionObserver((es) => {
  for (const e of es) if (e.isIntersecting && e.target.id !== where) { if (where) wal.set('page.section', e.target.id); where = e.target.id; }
}, { rootMargin: '-50% 0px -50% 0px' });
sections.forEach((s) => reading.observe(s));

/* ---- Packets only move while their drawing is on screen ---- */
const packets = new IntersectionObserver((es) => es.forEach((e) => { const s = e.target as SVGSVGElement; if (e.isIntersecting && !calm) s.unpauseAnimations(); else s.pauseAnimations(); }));
document.querySelectorAll<SVGSVGElement>('[data-packets]').forEach((s) => { s.pauseAnimations(); packets.observe(s); });

/* ---- Numbers count up once ---- */
if (!calm) {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    const el = e.target as HTMLElement, full = el.textContent!, parts = [...full.matchAll(/[\d,]*\.?\d+/g)], m = parts.at(-1);
    if (!m) return;
    const end = Number(m[0].replaceAll(',', '')), dec = m[0].split('.')[1]?.length ?? 0, t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 1100)), v = end * (1 - (1 - k) ** 4);
      el.textContent = k === 1 ? full : full.slice(0, m.index) + v.toLocaleString('en', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + full.slice(m.index + m[0].length);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('[data-count]').forEach((n) => io.observe(n));
}

/* ---- Demos load just before they are needed ---- */
const demos: Record<string, () => Promise<{ default: (el: HTMLElement) => void }>> = {
  raft: () => import('./demos/raft'), pay: () => import('./demos/pay'), blast: () => import('./demos/blast'), rollout: () => import('./demos/rollout'),
};
const near = new IntersectionObserver((es) => es.forEach(async (e) => {
  if (!e.isIntersecting) return;
  near.unobserve(e.target);
  const el = e.target as HTMLElement;
  (await demos[el.dataset.demo!]!()).default(el);
  el.dataset.ready = '';
}), { rootMargin: '600px 0px' });
document.querySelectorAll('[data-demo]').forEach((d) => near.observe(d));

/* ---- Terminal: / or Ctrl+K ---- */
const openTerminal = async () => (await import('./terminal')).open();
addEventListener('keydown', (e) => {
  const typing = (e.target as HTMLElement).closest?.('input, textarea, [contenteditable]');
  if ((e.key === '/' && !typing && !e.ctrlKey && !e.metaKey) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); openTerminal(); }
});
document.querySelectorAll('[data-terminal]').forEach((b) => b.addEventListener('click', openTerminal));

/* ---- Copy email ---- */
document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
  const note = b.parentElement!.querySelector('[role=status]')!;
  try { await navigator.clipboard.writeText(b.dataset.copy!); note.textContent = 'Copied.'; } catch { location.href = 'mailto:' + b.dataset.copy; }
}));

/* ---- Entrances: content below the first screen rises in, and headings get their blueprint box ---- */
const arrow = '<svg viewBox="0 0 18 20"><path d="M1 1l5 17 3.4-6.6L16 9z" fill="#f3efe8" stroke="#08080a"/></svg>';
const select = (el: HTMLElement) => {
  const box = document.createElement('span');
  box.className = 'sel';
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = `<i class="sel-box"></i><i class="sel-tag"></i><i class="sel-arrow">${arrow}</i>`;
  (box.children[1] as HTMLElement).textContent = `${el.offsetWidth} × ${el.offsetHeight}`;
  el.append(box);
};
const enter = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  enter.unobserve(e.target);
  const el = e.target as HTMLElement;
  if (el.matches('[data-select]')) select(el);
  if (el.classList.contains('wait')) { el.classList.add('come'); el.classList.remove('wait'); setTimeout(() => el.classList.remove('come'), 1400); }
}), { rootMargin: '0px 0px -12% 0px' });
document.querySelectorAll<HTMLElement>('[data-select], [data-reveal]').forEach((el) => {
  if (!calm && !death && el.matches('[data-reveal]') && !el.closest('header')) { el.classList.add('wait'); el.style.setProperty('--late', `${Number(el.dataset.reveal || 0) * 0.09}s`); }
  enter.observe(el);
});

/* ---- Mouse only: light follows the cursor on panels, buttons lean towards it ---- */
if (!calm && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  let pull: HTMLElement | null = null;
  addEventListener('pointermove', (e) => {
    const at = e.target as Element, panel = at.closest?.<HTMLElement>('.panel, .demo'), btn = at.closest?.<HTMLElement>('.btn') ?? null;
    if (panel) { const b = panel.getBoundingClientRect(); panel.style.setProperty('--mx', `${e.clientX - b.left}px`); panel.style.setProperty('--my', `${e.clientY - b.top}px`); }
    if (pull && pull !== btn) pull.style.translate = '';
    if (btn) { const b = btn.getBoundingClientRect(); btn.style.translate = `${(e.clientX - b.left - b.width / 2) * 0.12}px ${(e.clientY - b.top - b.height / 2) * 0.22}px`; }
    pull = btn;
  }, { passive: true });
}

/* ---- Tour: the site plays itself ---- */
document.getElementById('tour')?.addEventListener('click', async () => { liveNow(); (await import('./tour')).start(); });
