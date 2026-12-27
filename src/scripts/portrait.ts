import portrait from '../data/portrait.json';
import source from './demos/raft-core.ts?raw';

/**
 * The hero scene. The face is made of this site's own Raft code, lit by a hanging lamp, in a visor of code.
 * It is a still picture: drawn once, then only again while the cursor is over it (characters near it glow
 * and scramble) or the eye beside it is turning towards the cursor. Nothing runs when nothing changes.
 */
type RGB = readonly [number, number, number];
const { cols: C0, rows: R0, levels, eye } = portrait;
const L0 = Uint8Array.from(levels, (c) => parseInt(c, 32));
const lines = source.split('\n').map((l) => l.replace(/[^\x20-\x7e]/g, ''));
const stream = source.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '').replace(/[^\x20-\x7e]+/g, ' ').replace(/\s+/g, ' ');

const hero = document.querySelector<HTMLElement>('.hero')!;
const canvas = document.getElementById('portrait') as HTMLCanvasElement;
const x = canvas.getContext('2d')!;
const layer = () => { const c = document.createElement('canvas'); return [c, c.getContext('2d')!] as const; };
const [face, fx] = layer(), [tint, tx] = layer(), [still, sx] = layer();
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const float = document.querySelector<HTMLElement>('.float')!;
let floatTop = 0;
let W = 0, H = 0, d = 1, small = false;
let C = C0, R = R0, fw = 0, fh = 0, ox = 0, oy = 0, cw = 0, ch = 0, font = '', mono = '';
let ax = 0, len = 0, ex = 0, ey = 0, er = 0;
const th = 0.12; // the angle the lamp hangs at
let power = 0, shown = 0;
let mx = -1e4, my = -1e4, gx = 0, gy = 0, moved = 0;
let raf = 0, last = 0, visible = true;

const char = (i: number) => stream[(i + Math.floor(i / C) * 47) % stream.length]!;
const level = (r: number, c: number) => (C === C0 ? L0[r * C0 + c]! : Math.max(L0[r * 2 * C0 + c * 2]!, L0[Math.min(R0 - 1, r * 2 + 1) * C0 + c * 2]!)) / 31;

function size() {
  small = hero.clientWidth <= 820;
  d = Math.min(devicePixelRatio || 1, small ? 1.75 : 2);
  W = canvas.width = Math.round(canvas.clientWidth * d);
  H = canvas.height = Math.round(canvas.clientHeight * d);
  const B = small ? H : H - 78 * d; // the face stands on the status strip
  const half = small && hero.clientWidth < 560 ? 2 : 1; // fewer, larger characters on phones
  C = Math.floor(C0 / half); R = Math.floor(R0 / half);
  fw = small ? Math.min(W * 1.06, H * 0.6) : Math.min(W * 0.7, B * 1.42);
  cw = fw / C; ch = cw / 0.6; fh = ch * R;
  ox = small ? (W - fw) / 2 - W * 0.05 : Math.min(W - fw * 0.93, W * 0.5 + 800 * d - fw * 0.9);
  oy = small ? 82 * d : B - fh + B * 0.01;
  font = `600 ${ch * 1.02}px "JetBrains Mono", monospace`;
  mono = `400 ${(small ? 9 : 11) * d}px "JetBrains Mono", monospace`;
  ax = small ? W * 0.425 : ox + fw * 0.4; len = small ? 60 * d : B * 0.105;
  er = small ? 27 * d : Math.min(W * 0.05, H * 0.085);
  ex = small ? W - 46 * d : ox + fw * 0.755; ey = small ? 128 * d : H * 0.27;
  floatTop = float.offsetTop * d;
  still.width = W; still.height = H;
  face.width = tint.width = Math.ceil(fw); face.height = tint.height = Math.ceil(fh);
}

/** Draws rows a..b of the face, and the plain source code it comes out of. */
function rows(a: number, b: number) {
  fx.font = font; fx.textAlign = 'center'; fx.textBaseline = 'middle'; fx.fillStyle = '#fff';
  for (let r = a; r < b; r++) {
    const line = String(r + 1).padStart(3) + '  ' + (lines[r] ?? '');
    for (let c = 0; c < C; c++) {
      const l = level(r, c), X = (c + 0.5) * cw, Y = (r + 0.5) * ch;
      if (l < 0.03) {
        const s = small ? undefined : line[c - 8];
        if (s && s !== ' ') { fx.globalAlpha = 0.2; fx.fillText(s, X, Y); }
        continue;
      }
      fx.globalAlpha = l * l * 0.5; // the tone behind each character carries the photograph
      fx.fillRect(X - cw / 2, Y - ch / 2, cw + 0.6, ch + 0.6);
      fx.globalAlpha = Math.min(1, l * 1.25);
      fx.fillText(char(r * C + c), X, Y);
    }
  }
  fx.globalAlpha = 1;
}
let job = 0;
function print(perFrame: number, done = () => {}) {
  const mine = ++job;
  shown = 0;
  fx.clearRect(0, 0, fw, fh);
  const step = () => {
    if (mine !== job) return;
    const to = Math.min(R, shown + perFrame);
    rows(shown, to);
    shown = to;
    if (power < 1 || shown === R) { paint(); draw(0); }
    if (shown < R) requestAnimationFrame(step); else done();
  };
  step();
}

const rgb = (c: RGB, a = 1) => `rgb(${c.map(Math.round).join(' ')} / ${a.toFixed(3)})`;
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] * k + b[0] * (1 - k), a[1] * k + b[1] * (1 - k), a[2] * k + b[2] * (1 - k)];
const COLD: RGB = [64, 130, 168];
const LIGHT: [number, RGB, number][] = [[0, [255, 240, 214], 1], [0.38, [255, 206, 138], 1], [0.68, [240, 138, 66], 0.95], [0.9, [112, 116, 130], 0.7], [1, [62, 110, 140], 0.5]];

// The eye: particles in an almond, brighter round the iris. Positions are in units of its radius.
const motes = Array.from({ length: 620 }, (_, i) => {
  const u = ((i * 0.61803) % 1) * 2 - 1, v = ((i * 0.75488) % 1) * 2 - 1, edge = 0.62 * (1 - u * u);
  return [u * 1.45, v * edge, i % 7 === 0 ? 1 : 0.35 + ((i * 37) % 50) / 100] as const;
});
const rays = Array.from({ length: 84 }, (_, i) => [(i / 84) * Math.PI * 2, 0.2 + ((i * 53) % 17) / 90, 0.36 + ((i * 29) % 23) / 110] as const);

function drawEye(lit: number) {
  const ix = ex + gx * er * 0.42, iy = ey + gy * er * 0.16;
  const n = small ? 260 : motes.length, p = Math.max(1, d * (small ? 0.9 : 1.2));
  x.fillStyle = rgb(mix([255, 226, 186], [120, 196, 226], lit));
  for (let i = 0; i < n; i++) {
    const [u, v, a] = motes[i]!, X = ex + u * er, Y = ey + v * er;
    if (Math.hypot(X - ix, Y - iy) < er * 0.4) continue;
    x.globalAlpha = a * 0.75; x.fillRect(X, Y, p, p);
  }
  x.globalAlpha = 1;
  x.save();
  x.translate(ix, iy);
  x.strokeStyle = rgb(mix([255, 214, 150], [130, 205, 235], lit), 0.95); x.lineWidth = d;
  x.beginPath();
  for (const [a, r0, r1] of rays) { x.moveTo(Math.cos(a) * er * r0, Math.sin(a) * er * r0); x.lineTo(Math.cos(a) * er * r1, Math.sin(a) * er * r1); }
  x.stroke();
  x.fillStyle = '#08080a'; x.beginPath(); x.arc(0, 0, er * 0.17, 0, 7); x.fill();
  x.fillStyle = '#fff'; x.fillRect(er * 0.04, -er * 0.09, p * 1.8, p * 1.8);
  x.restore();
  return [ix, iy] as const;
}

// The visor, in units of the 690 x 512 picture the face was made from.
const VISOR = new Path2D('M184 186 Q308 160 437 178 L433 236 Q429 253 402 253 L342 253 Q324 251 316 240 Q308 231 299 241 Q288 257 270 257 L213 259 Q191 257 188 239 Z');
const LENS = [[266, 217], [375, 214]] as const;
const CYAN: RGB = [92, 205, 240], ICE: RGB = [226, 250, 255];
const VX = 178, VY = 160;

function visor(c: CanvasRenderingContext2D) {
  const u = fw / 690, v = fh / 512;
  c.save();
  c.translate(ox, oy); c.scale(u, v);
  c.fillStyle = '#04080e'; c.fill(VISOR);
  c.save(); c.clip(VISOR);
  for (const [a, b] of LENS) {
    const g = c.createRadialGradient(a, b, 0, a, b, 58);
    g.addColorStop(0, rgb(CYAN, 0.42)); g.addColorStop(1, rgb(CYAN, 0));
    c.fillStyle = g; c.fillRect(VX, VY, 270, 110);
  }
  c.scale(1 / u, 1 / v);
  c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle';
  const c0 = Math.floor((VX * u) / cw), c1 = Math.ceil((440 * u) / cw), r0 = Math.floor((VY * v) / ch), r1 = Math.ceil((262 * v) / ch);
  for (let r = r0; r < r1; r++) for (let k = c0; k < c1; k++) {
    const X = (k + 0.5) * cw, Y = (r + 0.5) * ch;
    const on = LENS.some(([a, b]) => ((X / u - a) / 19) ** 4 + ((Y / v - b) / 21) ** 4 < 1);
    if (on) { c.fillStyle = rgb(CYAN, 0.62); c.fillRect(X - cw / 2, Y - ch / 2, cw + 0.6, ch + 0.6); }
    c.fillStyle = on ? rgb(ICE) : rgb(CYAN, 0.2 + ((r * 5) % 4) * 0.07);
    c.fillText(stream[(r * 211 + k) % stream.length]!, X, Y);
  }
  c.restore();
  // Lamp light along the top edge, its own light below.
  const g = c.createLinearGradient(0, 170, 0, 258);
  g.addColorStop(0, rgb([255, 214, 150], 0.25 + 0.7 * power)); g.addColorStop(0.45, rgb(CYAN, 0.6)); g.addColorStop(1, rgb(CYAN, 0.95));
  c.strokeStyle = g; c.lineJoin = 'round';
  for (const [wide, a] of [[13, 0.05], [9, 0.08], [5.5, 0.16]] as const) { c.lineWidth = wide; c.globalAlpha = a; c.stroke(VISOR); }
  c.globalAlpha = 1; c.lineWidth = small ? 2.2 : 1.6; c.stroke(VISOR);
  c.restore();
}

/** Thin lines from the eye to what it is tracking, with corner handles, as in a camera overlay. */
function track(ix: number, iy: number) {
  const bx = ox + eye[0]! * fw, by = oy + eye[1]! * fh, bw = fw * 0.066, bh = fh * 0.05;
  x.lineWidth = d; x.strokeStyle = 'rgb(111 211 238 / .75)'; x.font = mono; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  if (shown > R * eye[1]!) {
    x.strokeRect(bx - bw, by - bh, bw * 2, bh * 2);
    x.fillStyle = '#6fd3ee';
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) x.fillRect(bx + sx * bw - 2 * d, by + sy * bh - 2 * d, 4 * d, 4 * d);
    x.strokeStyle = 'rgb(111 211 238 / .4)';
    x.beginPath(); x.moveTo(bx + bw, by - bh); x.lineTo(ix - er * 0.3, iy + er * 0.3); x.stroke();
  }
  if (floatTop) {
    x.strokeStyle = 'rgb(111 211 238 / .35)';
    x.beginPath(); x.moveTo(ix, iy + er * 0.4); x.lineTo(ex + er * 0.2, floatTop); x.stroke();
  }
}

/** Everything that does not move, with the lamp at its current brightness. */
function paint() {
  const c = sx, lit = power;
  c.clearRect(0, 0, W, H);
  const bx = ax + Math.sin(th) * len, by = Math.cos(th) * len;
  let g = c.createRadialGradient(bx, by + H * 0.1, 0, bx + Math.sin(th) * H * 0.5, by + H * 0.42, H * 1.05);
  g.addColorStop(0, rgb([255, 160, 70], 0.28 * lit)); g.addColorStop(0.35, rgb([190, 84, 26], 0.15 * lit)); g.addColorStop(0.66, rgb([120, 46, 14], 0.05 * lit)); g.addColorStop(1, 'rgb(60 24 8 / 0)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);

  // Warm where the lamp reaches, cold blueprint blue where it does not.
  const lx = bx - ox + Math.sin(th) * fh * 0.75, ly = by - oy + fh * 0.36;
  tx.globalCompositeOperation = 'copy'; tx.drawImage(face, 0, 0); tx.globalCompositeOperation = 'source-in';
  g = tx.createRadialGradient(lx, ly, fh * 0.05, lx, ly, fh * 0.95);
  for (const [p, k, a] of LIGHT) g.addColorStop(p, rgb(mix(k, COLD, lit), a * lit + 0.42 * (1 - lit)));
  tx.fillStyle = g; tx.fillRect(0, 0, fw, fh);
  c.drawImage(tint, ox, oy);
  if (shown > R * 0.5) visor(c);

  // The lamp.
  const s = small ? 30 * d : Math.min(W * 0.05, H * 0.075);
  c.strokeStyle = '#5a5148'; c.lineWidth = 2 * d; c.beginPath(); c.moveTo(ax, 0); c.lineTo(bx, by); c.stroke();
  c.save(); c.translate(bx, by); c.rotate(-th);
  if (lit > 0.02) {
    g = c.createRadialGradient(0, s * 0.62, 0, 0, s * 0.62, s * 2.6);
    g.addColorStop(0, rgb([255, 226, 170], 0.85 * lit)); g.addColorStop(0.25, rgb([255, 180, 84], 0.35 * lit)); g.addColorStop(1, 'rgb(255 160 60 / 0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, s * 0.62, s * 2.6, 0, 7); c.fill();
  }
  c.fillStyle = rgb(mix([255, 244, 218], [64, 62, 58], lit)); c.beginPath(); c.arc(0, s * 0.6, s * 0.2, 0, 7); c.fill();
  g = c.createLinearGradient(-s * 0.7, 0, s * 0.7, 0);
  g.addColorStop(0, '#17130f'); g.addColorStop(0.4, rgb(mix([112, 70, 34], [44, 40, 36], lit))); g.addColorStop(1, '#17130f');
  c.fillStyle = g; c.beginPath(); c.moveTo(-s * 0.13, -s * 0.12); c.lineTo(s * 0.13, -s * 0.12); c.quadraticCurveTo(s * 0.2, s * 0.25, s * 0.72, s * 0.6); c.lineTo(-s * 0.72, s * 0.6); c.quadraticCurveTo(-s * 0.2, s * 0.25, -s * 0.13, -s * 0.12); c.fill();
  c.strokeStyle = rgb([255, 200, 120], 0.9 * lit); c.lineWidth = 1.5 * d; c.beginPath(); c.moveTo(-s * 0.72, s * 0.6); c.lineTo(s * 0.72, s * 0.6); c.stroke();
  c.restore();
}

const overFace = () => mx > ox && mx < ox + fw && my > oy && my < oy + fh;
function draw(t: number) {
  x.clearRect(0, 0, W, H);
  x.drawImage(still, 0, 0);
  const r = fh * 0.1;
  if (overFace()) {
    const g = x.createRadialGradient(mx, my, 0, mx, my, r * 1.7);
    g.addColorStop(0, 'rgb(255 190 110 / .13)'); g.addColorStop(1, 'rgb(255 190 110 / 0)');
    x.fillStyle = g; x.fillRect(mx - r * 1.7, my - r * 1.7, r * 3.4, r * 3.4);
    x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
    const s = Math.floor(t / 90);
    for (let y = Math.max(0, Math.floor((my - r - oy) / ch)); y < Math.min(shown, (my + r - oy) / ch); y++) for (let c = Math.max(0, Math.floor((mx - r - ox) / cw)); c < Math.min(C, (mx + r - ox) / cw); c++) {
      const i = y * C + c, X = ox + (c + 0.5) * cw, Y = oy + (y + 0.5) * ch, near = 1 - Math.hypot(X - mx, Y - my) / r;
      if (near <= 0 || (i * 7919 + s * 104729) % 100 > near * 70 || level(y, c) < 0.03) continue;
      x.fillStyle = '#0a0a0b'; x.fillRect(X - cw / 2, Y - ch / 2, cw, ch);
      x.fillStyle = rgb([255, 226, 176], 0.3 + near * 0.6);
      x.fillText(stream[(i * 31 + s * 17) % stream.length]!, X, Y);
    }
  }
  const [ix, iy] = drawEye(power);
  track(ix, iy);
}

function loop(t: number) {
  raf = 0;
  if (!visible || document.hidden) return;
  const lighting = power < 1;
  if (lighting) { power = Math.min(1, power + Math.min(50, t - last) / 700); paint(); }
  const on = mx > -1e3, tgx = on ? Math.max(-1, Math.min(1, (mx - ex) / (W * 0.4))) : -0.3, tgy = on ? Math.max(-1, Math.min(1, (my - ey) / (H * 0.4))) : 0.2;
  gx += (tgx - gx) * 0.14; gy += (tgy - gy) * 0.14;
  const turning = Math.hypot(tgx - gx, tgy - gy) > 0.004;
  // A cursor resting on the face keeps the letters flickering, but at a calm rate.
  if (lighting || turning || t - moved < 60 || t - last > 85) { draw(t); last = t; }
  if (lighting || turning || overFace() || t - moved < 60) raf = requestAnimationFrame(loop);
}
const wake = () => { if (!raf && W && visible && !calm.matches) raf = requestAnimationFrame(loop); };

function start() {
  size();
  gx = -0.3; gy = 0.2;
  const all = () => { power = 1; print(R, () => { paint(); draw(0); }); };
  if (calm.matches) all();
  else print(small ? 2 : 3, () => { last = performance.now(); wake(); });
  let w = canvas.clientWidth, h = canvas.clientHeight;
  new ResizeObserver(() => { if (canvas.clientWidth !== w || Math.abs(canvas.clientHeight - h) > 120) { w = canvas.clientWidth; h = canvas.clientHeight; size(); all(); } }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e!.isIntersecting; wake(); }).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  addEventListener('pointermove', (e) => {
    if (!visible || e.pointerType !== 'mouse') return;
    const b = canvas.getBoundingClientRect();
    mx = (e.clientX - b.left) * d; my = (e.clientY - b.top) * d; moved = performance.now();
    if (my > H) mx = -1e4;
    wake();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { mx = -1e4; moved = performance.now(); wake(); });
}

const idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 50));
document.fonts.load('600 12px "JetBrains Mono"').catch(() => {}).then(() => idle(start));
