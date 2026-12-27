/** Lets the things on the desk be dragged. A press that does not move still works as a normal link. */
export function mountDesk(desk: HTMLElement) {
  if (matchMedia('(max-width: 600px)').matches) return; // a plain grid of links on phones
  for (const el of desk.children as Iterable<Element> & HTMLCollectionOf<HTMLElement>) {
    const it = el as HTMLElement;
    it.draggable = false;
    let x = 0, y = 0, sx = 0, sy = 0, held = false, moved = false;
    it.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      held = true; moved = false; sx = e.clientX - x; sy = e.clientY - y;
      it.setPointerCapture(e.pointerId);
    });
    it.addEventListener('pointermove', (e) => {
      if (!held) return;
      const nx = e.clientX - sx, ny = e.clientY - sy;
      if (!moved && Math.hypot(nx - x, ny - y) < 6) return;
      moved = true;
      it.dataset.held = '';
      // Keep it on the desk.
      x = Math.max(-it.offsetLeft, Math.min(desk.clientWidth - it.offsetLeft - it.offsetWidth, nx));
      y = Math.max(-it.offsetTop, Math.min(desk.clientHeight - it.offsetTop - it.offsetHeight, ny));
      it.style.setProperty('--dx', `${x}px`);
      it.style.setProperty('--dy', `${y}px`);
    });
    const drop = () => { held = false; delete it.dataset.held; };
    it.addEventListener('pointerup', drop);
    it.addEventListener('pointercancel', drop);
    it.addEventListener('click', (e) => { if (moved) e.preventDefault(); moved = false; });
  }
}
