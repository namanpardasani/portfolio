import portrait from '../data/portrait.json';

/**
 * The portrait is text: brightness decides how strongly each character is lit.
 * The still image is drawn once to an offscreen layer; each frame repaints only
 * the characters near the cursor.
 */
const { cols, rows, levels } = portrait;
const canvas = document.getElementById('portrait') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const still = document.createElement('canvas');
const layer = still.getContext('2d')!;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const source =
  'wal.append(rec);fsync(fd);if(votes>n/2)becomeLeader(term);ledger.post({debit,credit});' +
  'assert(sum(debits)===sum(credits));outbox.publish(evt);bloom.mayContain(key);graph.callers(fn);hash(user)%100<rollout;';
const noise = 'abcdef0123456789{}[]()<>=+*/&|;:#$%';
const lv = Uint8Array.from(levels, (c) => parseInt(c, 16));
const glyph = Array.from(lv, (_, i) => source[(i + Math.floor(i / cols) * 31) % source.length]!);

// Shadows lean blueprint cyan, light leans lamp amber, highlights go warm white.
const palette = Array.from({ length: 16 }, (_, l) =>
  l === 0 ? '' : l < 7 ? `rgb(88 176 205 / ${0.2 + l * 0.09})` : l < 12 ? `rgb(255 ${150 + (l - 7) * 10} ${62 + (l - 7) * 16} / ${0.62 + (l - 7) * 0.07})` : `rgb(255 ${206 + (l - 12) * 12} ${140 + (l - 12) * 26})`,
);

let w = 0, cw = 0, ch = 0, font = '';
let raf = 0, last = 0, visible = false;
const pointer = { x: 0, y: 0, on: false };
const spot = { x: 0, y: 0 };

let job = 0;
/** Draws the still picture a few rows per frame, so it prints itself and never blocks the page. */
function setup(done = () => {}) {
  const size = canvas.clientWidth;
  if (!size) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  w = Math.round(size * dpr);
  canvas.width = canvas.height = still.width = still.height = w;
  cw = w / cols;
  ch = w / rows;
  font = `600 ${ch * 0.98}px "JetBrains Mono", Consolas, monospace`;
  layer.font = ctx.font = font;
  layer.textAlign = ctx.textAlign = 'center';
  layer.textBaseline = ctx.textBaseline = 'middle';
  const mine = ++job;
  let i = 0;
  const rowsPerFrame = calm.matches ? rows : 4;
  const print = () => {
    if (mine !== job) return;
    for (const end = Math.min(lv.length, i + cols * rowsPerFrame); i < end; i++) {
      const l = lv[i]!;
      if (!l) continue;
      layer.fillStyle = palette[l]!;
      layer.fillText(glyph[i]!, ((i % cols) + 0.5) * cw, (Math.floor(i / cols) + 0.5) * ch);
    }
    if (!crash) { ctx.clearRect(0, 0, w, w); ctx.drawImage(still, 0, 0); }
    if (i < lv.length) requestAnimationFrame(print); else done();
  };
  print();
}

// Click to crash it: characters scatter, then return in the order they were "logged".
const lit = Array.from(lv.keys()).filter((i) => lv[i]);
const FALL = 700, REPLAY = 850, DONE = 2350;
const status = document.getElementById('crash-status')!;
const kill = document.getElementById('crash') as HTMLButtonElement;
const idle = status.textContent!;
let crash: { t: number; x: number; y: number } | null = null;

function crashAt(x: number, y: number) {
  if (crash || !w || calm.matches) return;
  crash = { t: performance.now(), x: x * w, y: y * w };
  kill.disabled = true;
  status.textContent = 'process killed';
  wake();
}

function drawCrash(t: number) {
  const { x: ox, y: oy, t: t0 } = crash!;
  const dt = Math.max(0, t - t0);
  ctx.clearRect(0, 0, w, w);
  if (dt < FALL) {
    const s = dt / 1000;
    ctx.globalAlpha = 1 - dt / FALL;
    for (const i of lit) {
      const px = ((i % cols) + 0.5) * cw, py = (Math.floor(i / cols) + 0.5) * ch;
      const rnd = ((i * 7919) % 997) / 997;
      const d = Math.hypot(px - ox, py - oy) || 1;
      const v = (w * (0.25 + rnd * 0.7)) / (0.5 + (d / w) * 2);
      ctx.fillStyle = palette[lv[i]!]!;
      ctx.fillText(glyph[i]!, px + ((px - ox) / d) * v * s, py + ((py - oy) / d) * v * s + w * 0.9 * s * s);
    }
    ctx.globalAlpha = 1;
    return;
  }
  if (dt < REPLAY) return;
  const n = Math.min(lit.length, Math.floor(((dt - REPLAY) / (DONE - REPLAY)) * lit.length));
  for (let k = 0; k < n; k++) {
    const i = lit[k]!;
    ctx.fillStyle = n - k < 140 ? '#eafaff' : palette[lv[i]!]!;
    ctx.fillText(glyph[i]!, ((i % cols) + 0.5) * cw, (Math.floor(i / cols) + 0.5) * ch);
  }
  status.textContent = `replay ${n}/${lit.length}`;
  if (n === lit.length) {
    status.textContent = `${lit.length - n} characters lost`;
    crash = null;
    kill.disabled = false;
    setTimeout(() => { if (!crash) status.textContent = idle; }, 4000);
  }
}

function draw(t: number) {
  if (crash) return drawCrash(t);
  // With no cursor on it, a light drifts slowly across the figure.
  const tx = pointer.on ? pointer.x * w : w * (0.5 + 0.34 * Math.sin(t / 2600));
  const ty = pointer.on ? pointer.y * w : w * (0.48 + 0.24 * Math.sin(t / 1900 + 1));
  const k = pointer.on ? 0.35 : 0.08;
  spot.x += (tx - spot.x) * k;
  spot.y += (ty - spot.y) * k;

  const r = w * (pointer.on ? 0.15 : 0.1);
  ctx.clearRect(0, 0, w, w);
  ctx.drawImage(still, 0, 0);
  ctx.save();
  ctx.beginPath();
  ctx.arc(spot.x, spot.y, r, 0, 7);
  ctx.clip();
  ctx.clearRect(spot.x - r, spot.y - r, r * 2, r * 2);
  const step = Math.floor(t / 70);
  for (let y = Math.max(0, Math.floor((spot.y - r) / ch)); y <= Math.min(rows - 1, (spot.y + r) / ch); y++) {
    for (let x = Math.max(0, Math.floor((spot.x - r) / cw)); x <= Math.min(cols - 1, (spot.x + r) / cw); x++) {
      const px = (x + 0.5) * cw, py = (y + 0.5) * ch;
      const near = 1 - Math.hypot(px - spot.x, py - spot.y) / r;
      if (near < -0.1) continue;
      const i = y * cols + x;
      const l = lv[i]!;
      const h = (i * 7919 + step * 104729) >>> 0;
      const swap = near > 0 && h % 100 < near * 130;
      if (l && !swap) {
        ctx.fillStyle = palette[l]!;
        ctx.fillText(glyph[i]!, px, py);
      } else if (near > 0) {
        ctx.fillStyle = l ? `rgb(190 240 255 / ${0.45 + near * 0.55})` : `rgb(111 211 238 / ${near * 0.32})`;
        ctx.fillText(noise[h % noise.length]!, px, py);
      }
    }
  }
  ctx.restore();
}

function loop(t: number) {
  raf = visible && !document.hidden && !calm.matches ? requestAnimationFrame(loop) : 0;
  if (t - last < (pointer.on || crash ? 15 : 40)) return;
  last = t;
  draw(t);
}
const wake = () => { if (!raf && w && visible && !calm.matches) raf = requestAnimationFrame(loop); };

function start() {
  let printed = false;
  setup(() => { printed = true; wake(); });
  spot.x = spot.y = w / 2;
  let size = canvas.clientWidth;
  new ResizeObserver(() => {
    if (canvas.clientWidth !== size) { size = canvas.clientWidth; setup(); }
  }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e!.isIntersecting; if (printed) wake(); }).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  calm.addEventListener('change', () => { setup(); wake(); });
  addEventListener('pointermove', (e) => {
    const b = canvas.getBoundingClientRect();
    pointer.x = (e.clientX - b.left) / b.width;
    pointer.y = (e.clientY - b.top) / b.height;
    pointer.on = pointer.x > -0.05 && pointer.x < 1.05 && pointer.y > -0.05 && pointer.y < 1.05;
  }, { passive: true });
  kill.addEventListener('click', () => crashAt(0.5, 0.5));
  canvas.addEventListener('click', (e) => {
    const b = canvas.getBoundingClientRect();
    crashAt((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
  });
  document.documentElement.addEventListener('pointerleave', () => (pointer.on = false));
}

const whenIdle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 50));
document.fonts.load('600 12px "JetBrains Mono"').catch(() => {}).then(() => whenIdle(start));
