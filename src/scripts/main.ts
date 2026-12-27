const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const mouse = !calm && matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---- Architecture drawings appear box by box as you scroll ---- */
const scrubs = calm ? [] : [...document.querySelectorAll<HTMLElement>('[data-scrub]')];
let queued = false;
function scrub() {
  queued = false;
  const vh = innerHeight;
  for (const el of scrubs) {
    const b = el.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (vh * 0.92 - b.top) / (b.height * 0.75 + vh * 0.22)));
    if (p > Number(el.style.getPropertyValue('--p') || -1)) el.style.setProperty('--p', p.toFixed(4)); // a drawing never undraws
  }
}
if (scrubs.length) {
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(scrub); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();
}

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
const said = document.getElementById('said')!;
document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((b) => {
  const label = b.textContent!;
  let timer = 0;
  b.style.minWidth = 'max-content';
  b.addEventListener('click', async () => {
    let done = true;
    try { await navigator.clipboard.writeText(b.dataset.copy!); } catch {
      // Older browsers and blocked clipboards: copy through a selected text box.
      const t = document.createElement('textarea');
      t.value = b.dataset.copy!; t.style.cssText = 'position:fixed;opacity:0';
      document.body.append(t); t.select(); done = document.execCommand('copy'); t.remove(); b.focus();
    }
    const w = b.offsetWidth;
    b.textContent = done ? 'Copied ✓' : b.dataset.copy!;
    if (done) { b.style.width = `${w}px`; b.style.justifyContent = 'center'; }
    said.textContent = done ? 'Email address copied' : '';
    clearTimeout(timer);
    timer = window.setTimeout(() => { b.textContent = label; b.style.width = ''; said.textContent = ''; }, 2200);
  });
});

/* ---- Entrances: cards fade up one after another, headings rise line by line from behind a mask ---- */
function lines(el: HTMLElement) {
  const before = el.innerHTML, words: { el: HTMLElement; top: number }[] = [];
  const split = (node: Node, cls: string) => {
    for (const n of [...node.childNodes]) {
      if (n.nodeType === Node.TEXT_NODE) {
        const f = document.createDocumentFragment();
        for (const w of n.textContent!.split(/(\s+)/)) {
          if (!w) continue;
          if (!w.trim()) { f.append(' '); continue; }
          const s = document.createElement('span');
          s.className = cls; s.textContent = w;
          words.push({ el: s, top: 0 }); f.append(s);
        }
        (n as ChildNode).replaceWith(f);
      } else split(n, (n as HTMLElement).className);
    }
  };
  split(el, '');
  words.forEach((w) => (w.top = w.el.offsetTop));
  const rows: HTMLElement[][] = [];
  words.forEach((w, i) => { if (!i || Math.abs(w.top - words[i - 1]!.top) > 8) rows.push([]); rows.at(-1)!.push(w.el); });
  el.replaceChildren(...rows.flatMap((r, i) => {
    const mask = document.createElement('span'), line = document.createElement('span');
    mask.className = 'mask';
    r.forEach((w, k) => { if (k) line.append(' '); line.append(w); });
    mask.append(line);
    line.animate([{ transform: 'translateY(112%)' }, { transform: 'none' }], { duration: 900, delay: i * 110, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    return i ? [' ', mask] : [mask];
  }));
  // Back to plain text once it has landed, so it wraps normally if the window changes.
  setTimeout(() => { el.innerHTML = before; }, 1000 + rows.length * 110);
}
if (!calm) {
  const enter = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    enter.unobserve(e.target);
    const el = e.target as HTMLElement;
    el.classList.remove('wait');
    if ('lines' in el.dataset) lines(el);
    else { el.classList.add('come'); setTimeout(() => el.classList.remove('come'), 1500); }
  }), { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll<HTMLElement>('[data-lines], [data-reveal]').forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight * 0.6) return; // already being read
    el.classList.add('wait');
    el.style.setProperty('--late', `${Number(el.dataset.reveal || 0) * 0.08}s`);
    enter.observe(el);
  });
}

/* ---- Mouse only: light follows the cursor on panels, buttons lean towards it, and the cursor is a lamp dot ---- */
if (mouse) {
  const dot = document.createElement('i'), ring = document.createElement('i');
  dot.className = 'cur dot'; ring.className = 'cur ring';
  dot.ariaHidden = ring.ariaHidden = 'true';
  let pull: HTMLElement | null = null, raf = 0, x = 0, y = 0, rx = 0, ry = 0, s = 1, ts = 1;
  const step = () => {
    rx += (x - rx) * 0.22; ry += (y - ry) * 0.22; s += (ts - s) * 0.2;
    ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0) scale(${s.toFixed(3)})`;
    raf = Math.abs(x - rx) + Math.abs(y - ry) + Math.abs(ts - s) * 20 > 0.2 ? requestAnimationFrame(step) : 0;
  };
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const at = e.target as Element, panel = at.closest?.<HTMLElement>('.panel, .demo'), btn = at.closest?.<HTMLElement>('.btn') ?? null;
    if (!dot.isConnected) { document.body.append(dot, ring); root.classList.add('cursor'); rx = e.clientX; ry = e.clientY; }
    x = e.clientX; y = e.clientY;
    dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    ts = at.closest?.('a, button, input, label') ? 1.7 : 1;
    root.classList.toggle('typing', !!at.closest?.('dialog, input[type=range]')); // the normal cursor is clearer here
    if (!raf) raf = requestAnimationFrame(step);
    if (panel) { const b = panel.getBoundingClientRect(); panel.style.setProperty('--mx', `${x - b.left}px`); panel.style.setProperty('--my', `${y - b.top}px`); }
    if (pull && pull !== btn) pull.style.translate = '';
    if (btn) { const b = btn.getBoundingClientRect(); btn.style.translate = `${(x - b.left - b.width / 2) * 0.12}px ${(y - b.top - b.height / 2) * 0.22}px`; }
    pull = btn;
  }, { passive: true });
  root.addEventListener('pointerleave', () => { root.classList.remove('cursor'); dot.remove(); ring.remove(); });
}

/* ---- Tour: the site plays itself ---- */
document.getElementById('tour')?.addEventListener('click', async () => (await import('./tour')).start());
