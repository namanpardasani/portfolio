/** Breaks everything on screen into words and lets it fall. The page reloads right after. */
export default async function shatter(x: number, y: number) {
  const pieces: HTMLElement[] = [];
  const seen = (r: DOMRect) => r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  while (walk.nextNode()) {
    const t = walk.currentNode as Text, p = t.parentElement!;
    if (t.data.trim() && !p.closest('svg, script, style, dialog, #boot, button, .btn, .skip') && seen(p.getBoundingClientRect())) texts.push(t);
  }
  for (const t of texts) {
    if (pieces.length > 260) break;
    const f = document.createDocumentFragment();
    for (const w of t.data.split(/(\s+)/)) {
      if (!w.trim()) { f.append(w); continue; }
      const s = document.createElement('span');
      s.textContent = w;
      s.style.display = 'inline-block';
      f.append(s);
      pieces.push(s);
    }
    t.replaceWith(f);
  }
  document.querySelectorAll<HTMLElement>('button, .btn, svg .node, canvas, .stage, .crash, .h').forEach((e) => { if (seen(e.getBoundingClientRect())) pieces.push(e); });
  document.documentElement.style.overflow = 'hidden';
  const runs = pieces.map((el) => {
    const r = el.getBoundingClientRect(), cx = r.left + r.width / 2 - x, cy = r.top + r.height / 2 - y, d = Math.hypot(cx, cy) || 1;
    const push = 26000 / (d + 130), spin = (Math.random() - 0.5) * (r.width > 300 ? 24 : 240);
    const base = getComputedStyle(el).transform, from = base === 'none' ? '' : base;
    return el.animate([
      { transform: `translate(0,0) ${from}` },
      { transform: `translate(${(cx / d) * push}px, ${(cy / d) * push - 30}px) rotate(${spin * 0.25}deg) ${from}`, offset: 0.22, easing: 'cubic-bezier(.5,0,.9,.5)' },
      { transform: `translate(${(cx / d) * push * 2}px, ${innerHeight * 1.25}px) rotate(${spin}deg) ${from}` },
    ], { duration: 950 + Math.random() * 350, delay: Math.min(d * 0.28, 320), fill: 'both', easing: 'ease-out' });
  });
  await Promise.race([Promise.allSettled(runs.map((r) => r.finished)), new Promise((r) => setTimeout(r, 1800))]);
}
