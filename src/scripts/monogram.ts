/**
 * The initials, cut into slabs. Each slab is a record: now and then one slips and is put back,
 * the cursor pushes them, and kill -9 drops them all before they replay in order.
 */
const canvas = document.getElementById('mark') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const face = document.createElement('canvas');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const note = document.getElementById('crash-status')!;
const kill = document.getElementById('crash') as HTMLButtonElement;
const invite = note.textContent!;

const N = 11, FALL = 760, STEP = 115, ROOM = 0.1; // ROOM: empty margin each side for slabs to slide into
const slabs = Array.from({ length: N }, () => ({ x: 0, v: 0, to: 0 }));
let w = 0, h = 0, raf = 0, last = 0, visible = false, died = 0, side = 1, slip = 0;
const pointer = { x: 0, y: -1, dx: 0 };

function setup() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  w = canvas.width = face.width = Math.round(canvas.clientWidth * dpr);
  h = canvas.height = face.height = Math.round(canvas.clientHeight * dpr);
  if (!w) return;
  const f = face.getContext('2d')!;
  const css = getComputedStyle(canvas);
  f.font = `800 100px ${css.fontFamily}`;
  const m = f.measureText('NP');
  const inkW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, inkH = m.actualBoundingBoxAscent;
  // Fill the frame exactly: the letters are a shape here, not text.
  f.setTransform((w * (1 - 2 * ROOM)) / inkW, 0, 0, h / inkH, w * ROOM, h);
  f.fillStyle = css.color;
  f.fillText('NP', m.actualBoundingBoxLeft, 0);
  draw(performance.now());
}

function draw(t: number) {
  ctx.clearRect(0, 0, w, h);
  const each = h / N, gap = Math.max(2, h * 0.009);
  const dt = died ? t - died : 0;
  slabs.forEach((s, i) => {
    let x = s.x * w, y = i * each;
    if (died) {
      const back = dt - FALL - i * STEP;
      if (back < 0) {
        // Falling: the lowest slab goes first, the rest follow it down.
        const k = Math.max(0, dt - (N - 1 - i) * 22) / 1000;
        x += (i % 2 ? 1 : -1) * w * 0.22 * k;
        y += h * 4.6 * k * k;
        if (y > h) return;
      } else x += (i % 2 ? 1 : -1) * w * 1.1 * (1 - Math.min(1, back / 320)) ** 3;
    }
    ctx.drawImage(face, 0, i * each, w, each - gap, x, y, w, each - gap);
  });
}

function step(t: number) {
  const dt = Math.min(0.033, (t - last) / 1000);
  last = t;
  let moving = !!died;
  slabs.forEach((s, i) => {
    const near = pointer.y < 0 ? 0 : Math.max(0, 1 - Math.abs((i + 0.5) / N - pointer.y) * 4.5);
    const goal = Math.max(-ROOM, Math.min(ROOM, s.to + near * pointer.dx));
    s.v += ((goal - s.x) * 210 - s.v * 17) * dt;
    s.x += s.v * dt;
    if (Math.abs(s.v) > 0.0005 || Math.abs(goal - s.x) > 0.0005) moving = true;
  });
  if (died) {
    const n = Math.max(0, Math.min(N, Math.floor((t - died - FALL) / STEP)));
    note.textContent = n ? `replay ${n}/${N}` : 'process killed';
    if (t - died > FALL + N * STEP + 320) {
      died = 0;
      kill.disabled = false;
      note.textContent = `${N - n} pieces lost`;
      setTimeout(() => { if (!died) note.textContent = invite; }, 4000);
    }
  }
  draw(t);
  raf = moving && visible && !document.hidden ? requestAnimationFrame(step) : 0;
}
const wake = () => { if (!raf && w && visible && !calm.matches) { last = performance.now(); raf = requestAnimationFrame(step); } };

function crash() {
  if (died || calm.matches) return;
  died = performance.now();
  kill.disabled = true;
  wake();
}

document.fonts.load('800 100px "Sofia Condensed"', 'NP').catch(() => {}).then(() => {
  setup();
  new ResizeObserver(() => { if (Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 2)) !== w) setup(); }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e!.isIntersecting; wake(); }).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  kill.addEventListener('click', crash);
  canvas.addEventListener('click', crash);
  canvas.addEventListener('pointermove', (e) => {
    const b = canvas.getBoundingClientRect(), x = (e.clientX - b.left) / b.width;
    if (pointer.y >= 0) pointer.dx = Math.max(-ROOM, Math.min(ROOM, pointer.dx + (x - pointer.x) * 0.55));
    pointer.x = x;
    pointer.y = (e.clientY - b.top) / b.height;
    wake();
  }, { passive: true });
  canvas.addEventListener('pointerleave', () => { pointer.y = -1; pointer.dx = 0; wake(); });
  // A small failure and recovery, every few seconds.
  setInterval(() => {
    if (!visible || died || document.hidden || calm.matches || pointer.y >= 0) return;
    slip = (slip + 4) % N;
    side = -side;
    const s = slabs[slip]!;
    s.to = side * ROOM * 0.8;
    wake();
    setTimeout(() => { s.to = 0; wake(); }, 900);
  }, 2600);
});
