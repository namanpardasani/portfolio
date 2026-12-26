import portrait from '../data/portrait.json';
import source from './demos/raft-core.ts?raw';
import { wal } from './wal';

/**
 * The hero scene. The face is made of this site's own Raft code and lit by a hanging lamp you can swing.
 * It wears a visor of live code. The eyes in it, and the one beside it, follow the cursor. kill -9 cuts the power: the face is lost, then rebuilt row by row.
 * The characters are drawn once to a layer; each frame only recolours that layer with the light.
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
const scene = canvas.parentElement!;
const [face, fx] = layer(), [tint, tx] = layer(), [glass, vx] = layer();
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const note = document.getElementById('crash-status')!;
const kill = document.getElementById('crash') as HTMLButtonElement;
const gaze = document.getElementById('gaze')!;
const invite = note.textContent!;

const float = document.querySelector<HTMLElement>('.float')!;
let floatTop = 0;
let W = 0, H = 0, d = 1, small = false;
let C = C0, R = R0, fw = 0, fh = 0, ox = 0, oy = 0, cw = 0, ch = 0, font = '', mono = '';
let ax = 0, len = 0, ex = 0, ey = 0, er = 0;
let th = calm.matches ? 0.1 : 0.5, om = 0, power = 0, want = 1, shown = 0;
let mx = -1e4, my = -1e4, gx = 0, gy = 0, drag = false, blink = 0, nextBlink = 2500;
/** How far the page has scrolled into the picture, 0 to 1. */
let dive = 0, dived = 0;
/** On short screens the scene is taller than the window: how much of it scrolls by before it sticks. */
let over = 0;
let raf = 0, last = 0, visible = true, busy = false;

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
  ax = small ? W * 0.44 : ox + fw * 0.4; len = small ? 60 * d : B * 0.105;
  er = small ? 27 * d : Math.min(W * 0.05, H * 0.085);
  ex = small ? W - 46 * d : ox + fw * 0.755; ey = small ? 128 * d : H * 0.27;
  floatTop = float.offsetTop * d;
  glass.width = Math.ceil(fw * 0.42); glass.height = Math.ceil(fh * 0.24); glassAt = -1e4;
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
    if (busy) note.textContent = `replay ${shown}/${R}`;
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
  const open = 1 - blink, ix = ex + gx * er * 0.42, iy = ey + gy * er * 0.16;
  const n = small ? 260 : motes.length, p = Math.max(1, d * (small ? 0.9 : 1.2));
  x.fillStyle = rgb(mix([255, 226, 186], [120, 196, 226], lit));
  for (let i = 0; i < n; i++) {
    const [u, v, a] = motes[i]!, X = ex + u * er, Y = ey + v * er * open;
    if (Math.hypot(X - ix, Y - iy) < er * 0.4) continue;
    x.globalAlpha = a * 0.75; x.fillRect(X, Y, p, p);
  }
  x.globalAlpha = 1;
  x.save();
  x.translate(ix, iy); x.scale(1, Math.max(0.06, open));
  x.strokeStyle = rgb(mix([255, 214, 150], [130, 205, 235], lit), 0.95); x.lineWidth = d;
  x.beginPath();
  for (const [a, r0, r1] of rays) { x.moveTo(Math.cos(a) * er * r0, Math.sin(a) * er * r0); x.lineTo(Math.cos(a) * er * r1, Math.sin(a) * er * r1); }
  x.stroke();
  x.fillStyle = '#08080a'; x.beginPath(); x.arc(0, 0, er * 0.17, 0, 7); x.fill();
  x.fillStyle = '#fff'; x.fillRect(er * 0.04, -er * 0.09, p * 1.8, p * 1.8);
  x.restore();
  return [ix, iy] as const;
}

/** Lines a cell's edges up with whole screen pixels, so neighbours meet without a seam. */
const snap = (at: number, by: number, z: number, from: number) => {
  const a = Math.round((at - from) * z), b = Math.round((at + by - from) * z);
  return [a / z + from, (b - a) / z] as const;
};

// The visor, in units of the 690 x 512 picture the face was made from.
const VISOR = new Path2D('M184 186 Q308 160 437 178 L433 236 Q429 253 402 253 L342 253 Q324 251 316 240 Q308 231 299 241 Q288 257 270 257 L213 259 Q191 257 188 239 Z');
const LENS = [[266, 217], [375, 214]] as const;
const CYAN: RGB = [92, 205, 240], ICE: RGB = [226, 250, 255], ALARM: RGB = [255, 78, 56];
/** The zoom at which drawn characters take over from the scaled picture. */
const NEAR = 4.5;
const VX = 178, VY = 160;
let glassAt = -1e4;

/** Draws the visor with the picture's corner at (X0, Y0). `view` is the part on screen, used when zoomed in. */
function visor(c: CanvasRenderingContext2D, X0: number, Y0: number, t: number, view?: { z: number; left: number; top: number }) {
  const u = fw / 690, v = fh / 512, off = want === 0, open = off ? 0.1 : Math.max(0.1, 1 - blink), hue = off ? ALARM : CYAN;
  c.save();
  c.translate(X0, Y0); c.scale(u, v);
  c.fillStyle = '#04080e'; c.fill(VISOR);
  c.save(); c.clip(VISOR);
  for (const [a, b] of LENS) {
    const g = c.createRadialGradient(a + gx * 15, b + gy * 7, 0, a + gx * 15, b + gy * 7, 58);
    g.addColorStop(0, rgb(hue, 0.42)); g.addColorStop(1, rgb(hue, 0));
    c.fillStyle = g; c.fillRect(VX, VY, 270, 110);
  }
  c.scale(1 / u, 1 / v);
  c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle';
  const c0 = Math.floor((VX * u) / cw), c1 = Math.ceil((440 * u) / cw), r0 = Math.floor((VY * v) / ch), r1 = Math.ceil((262 * v) / ch), s = Math.floor(t / 110);
  for (let r = r0; r < r1; r++) for (let k = c0; k < c1; k++) {
    const X = (k + 0.5) * cw, Y = (r + 0.5) * ch;
    if (view && (X + X0 + cw < view.left || X + X0 - cw > view.left + W / view.z || Y + Y0 + ch < view.top || Y + Y0 - ch > view.top + H / view.z)) continue;
    let on = 0;
    for (const [a, b] of LENS) if (((X / u - a - gx * 15) / 19) ** 4 + ((Y / v - b - gy * 7) / Math.max(21 * open, (ch / v) * 0.6)) ** 4 < 1) on = 1;
    if (on) {
      const [px, pw] = view ? snap(X + X0 - cw / 2, cw, view.z, view.left) : [X + X0 - cw / 2, cw + 0.6], [py, ph] = view ? snap(Y + Y0 - ch / 2, ch, view.z, view.top) : [Y + Y0 - ch / 2, ch + 0.6];
      c.fillStyle = rgb(hue, 0.62); c.fillRect(px - X0, py - Y0, pw, ph);
    }
    // Each row of code runs through the glass at its own pace.
    const code = stream[(r * 211 + k + Math.floor((s * (2 + (r % 3))) / 3)) % stream.length]!;
    c.fillStyle = on ? rgb(off ? [255, 226, 220] : ICE) : rgb(hue, 0.2 + ((r * 5) % 4) * 0.07);
    c.fillText(code, X, Y);
  }
  c.restore();
  // Lamp light along the top edge, its own light below.
  const g = c.createLinearGradient(0, 170, 0, 258);
  g.addColorStop(0, rgb([255, 214, 150], 0.25 + 0.7 * power)); g.addColorStop(0.45, rgb(hue, 0.6)); g.addColorStop(1, rgb(hue, 0.95));
  c.strokeStyle = g; c.lineJoin = 'round';
  if (!view) for (const [wide, a] of [[13, 0.05], [9, 0.08], [5.5, 0.16]] as const) { c.lineWidth = wide; c.globalAlpha = a; c.stroke(VISOR); }
  c.globalAlpha = 1; c.lineWidth = small ? 2.2 : 1.6; c.stroke(VISOR);
  c.restore();
}

/** Well inside the visor, where the face behind it cannot be seen. */
const inGlass = (X: number, Y: number) => { const a = (X / fw) * 690, b = (Y / fh) * 512; return a > 198 && a < 424 && b > 188 && b < 228; };

/** Close up, the face is redrawn one character at a time so it stays sharp. Only a few hundred fit on screen. */
function closeUp(z: number, left: number, top: number, lx: number, ly: number, lit: number) {
  const c0 = Math.max(0, Math.floor((left - ox) / cw)), c1 = Math.min(C, Math.ceil((left + W / z - ox) / cw));
  const r0 = Math.max(0, Math.floor((top - oy) / ch)), r1 = Math.min(shown, Math.ceil((top + H / z - oy) / ch));
  x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  const seen = shown > R * 0.5;
  for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) {
    const l = level(r, c), X = ox + (c + 0.5) * cw, Y = oy + (r + 0.5) * ch;
    if (l < 0.03 || (seen && inGlass(X - ox, Y - oy))) continue;
    const far = Math.hypot(X - ox - lx, Y - oy - ly) / (fh * 0.95), i = Math.max(1, LIGHT.findIndex(([p]) => p >= far)), a = LIGHT[i - 1]!, b = LIGHT[i]!;
    const tone = rgb(mix(mix(b[1], a[1], Math.min(1, Math.max(0, (far - a[0]) / (b[0] - a[0])))), COLD, lit));
    const [px, pw] = snap(X - cw / 2, cw, z, left), [py, ph] = snap(Y - ch / 2, ch, z, top);
    x.fillStyle = tone; x.globalAlpha = l * l * 0.5; x.fillRect(px, py, pw, ph);
    x.globalAlpha = Math.min(1, l * 1.25); x.fillText(char(r * C + c), X, Y);
  }
  x.globalAlpha = 1;
}

/** Thin lines from the eye to what it is tracking, with corner handles, as in a camera overlay. */
function track(ix: number, iy: number, z: number) {
  const bx = ox + eye[0]! * fw, by = oy + eye[1]! * fh, bw = fw * 0.066, bh = fh * 0.05;
  x.lineWidth = d / z; x.strokeStyle = 'rgb(111 211 238 / .75)'; x.font = mono; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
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
    if (mx > -1e3 && !small) {
      x.setLineDash([3 * d, 5 * d]); x.strokeStyle = 'rgb(255 214 150 / .4)';
      x.beginPath(); x.moveTo(ix, iy); x.lineTo(mx, my); x.stroke(); x.setLineDash([]);
    }
  }
}

function draw(t: number) {
  x.clearRect(0, 0, W, H);
  const bx = ax + Math.sin(th) * len, by = Math.cos(th) * len;
  const lit = power * (power < 0.95 && power > 0.05 ? 0.6 + 0.4 * Math.random() : 1);
  let g = x.createRadialGradient(bx, by + H * 0.1, 0, bx + Math.sin(th) * H * 0.5, by + H * 0.42, H * 1.05);
  g.addColorStop(0, rgb([255, 160, 70], 0.28 * lit)); g.addColorStop(0.35, rgb([190, 84, 26], 0.15 * lit)); g.addColorStop(0.66, rgb([120, 46, 14], 0.05 * lit)); g.addColorStop(1, 'rgb(60 24 8 / 0)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);

  // Warm where the lamp reaches, cold blueprint blue where it does not.
  // Scrolling dives into the tracked eye: zoom grows exponentially so it feels like steady speed.
  const z = dive ? 70 ** (dive ** 1.15) : 1, fx0 = ox + eye[0]! * fw, fy0 = oy + eye[1]! * fh;
  const sx = fx0 + (W / 2 - fx0) * Math.min(1, dive * 1.6), sy = fy0 + ((H + over * d) / 2 - fy0) * Math.min(1, dive * 1.6);
  if (dive) x.setTransform(z, 0, 0, z, sx - fx0 * z, sy - fy0 * z);
  const lx = bx - ox + Math.sin(th) * fh * 0.75, ly = by - oy + fh * 0.36;
  const left = fx0 - sx / z, top = fy0 - sy / z, seen = shown > R * 0.5;
  if (z > NEAR) closeUp(z, left, top, lx, ly, lit);
  else {
  tx.globalCompositeOperation = 'copy'; tx.drawImage(face, 0, 0); tx.globalCompositeOperation = 'source-in';
  g = tx.createRadialGradient(lx, ly, fh * 0.05, lx, ly, fh * 0.95);
  for (const [p, c, a] of LIGHT) g.addColorStop(p, rgb(mix(c, COLD, lit), a * lit + 0.42 * (1 - lit)));
  tx.fillStyle = g; tx.fillRect(0, 0, fw, fh);
  x.drawImage(tint, ox, oy);
  }

  // Characters near the cursor come loose.
  const r = fh * 0.1;
  if (mx > -1e3 && !dive && !calm.matches) {
    x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
    const s = Math.floor(t / 70);
    for (let y = Math.max(0, Math.floor((my - r - oy) / ch)); y < Math.min(shown, (my + r - oy) / ch); y++) for (let c = Math.max(0, Math.floor((mx - r - ox) / cw)); c < Math.min(C, (mx + r - ox) / cw); c++) {
      const i = y * C + c, X = ox + (c + 0.5) * cw, Y = oy + (y + 0.5) * ch, near = 1 - Math.hypot(X - mx, Y - my) / r;
      if (near <= 0 || (i * 7919 + s * 104729) % 100 > near * 85 || level(y, c) < 0.03) continue;
      x.fillStyle = '#0a0a0b'; x.fillRect(X - cw / 2, Y - ch / 2, cw, ch);
      x.fillStyle = rgb([150, 226, 246], 0.35 + near * 0.65);
      x.fillText(stream[(i * 31 + s * 17) % stream.length]!, X, Y);
    }
  }
  if (seen && z > NEAR) visor(x, ox, oy, t, { z, left, top });
  else if (seen) {
    const gu = (VX / 690) * fw - fw * 0.01, gv = (VY / 512) * fh - fh * 0.02;
    if (t - glassAt > (dive ? 140 : 50) || blink) { glassAt = t; vx.clearRect(0, 0, glass.width, glass.height); visor(vx, -gu, -gv, t); }
    x.drawImage(glass, ox + gu, oy + gv);
  }
  if (z < 7) { const [ix, iy] = drawEye(lit); track(ix, iy, z); }
  if (z > 7) {
    // Through the pupil: the last stretch closes to black.
    x.setTransform(1, 0, 0, 1, 0, 0);
    const k = Math.min(1, Math.max(0, (dive - 0.6) / 0.36)), reach = Math.hypot(W, H) * 0.62, midY = (H + over * d) / 2;
    g = x.createRadialGradient(W / 2, midY, 0, W / 2, midY, reach);
    g.addColorStop(0, `rgb(8 8 10 / ${k})`); g.addColorStop(Math.max(0.01, k * 0.98), `rgb(8 8 10 / ${k})`); g.addColorStop(1, `rgb(8 8 10 / ${k ** 3})`);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    return;
  }

  // The lamp.
  const s = small ? 30 * d : Math.min(W * 0.05, H * 0.075);
  x.strokeStyle = '#5a5148'; x.lineWidth = 2 * d; x.beginPath(); x.moveTo(ax, 0); x.lineTo(bx, by); x.stroke();
  x.save(); x.translate(bx, by); x.rotate(-th);
  if (lit > 0.02) {
    g = x.createRadialGradient(0, s * 0.62, 0, 0, s * 0.62, s * 2.6);
    g.addColorStop(0, rgb([255, 226, 170], 0.85 * lit)); g.addColorStop(0.25, rgb([255, 180, 84], 0.35 * lit)); g.addColorStop(1, 'rgb(255 160 60 / 0)');
    x.fillStyle = g; x.beginPath(); x.arc(0, s * 0.62, s * 2.6, 0, 7); x.fill();
  }
  x.fillStyle = rgb(mix([255, 244, 218], [64, 62, 58], lit)); x.beginPath(); x.arc(0, s * 0.6, s * 0.2, 0, 7); x.fill();
  g = x.createLinearGradient(-s * 0.7, 0, s * 0.7, 0);
  g.addColorStop(0, '#17130f'); g.addColorStop(0.4, rgb(mix([112, 70, 34], [44, 40, 36], lit))); g.addColorStop(1, '#17130f');
  x.fillStyle = g; x.beginPath(); x.moveTo(-s * 0.13, -s * 0.12); x.lineTo(s * 0.13, -s * 0.12); x.quadraticCurveTo(s * 0.2, s * 0.25, s * 0.72, s * 0.6); x.lineTo(-s * 0.72, s * 0.6); x.quadraticCurveTo(-s * 0.2, s * 0.25, -s * 0.13, -s * 0.12); x.fill();
  x.strokeStyle = rgb([255, 200, 120], 0.9 * lit); x.lineWidth = 1.5 * d; x.beginPath(); x.moveTo(-s * 0.72, s * 0.6); x.lineTo(s * 0.72, s * 0.6); x.stroke();
  x.restore();
  x.setTransform(1, 0, 0, 1, 0, 0);
}

function loop(t: number) {
  raf = visible && !document.hidden && !calm.matches ? requestAnimationFrame(loop) : 0;
  if (dive === dived && t - last < (small ? 40 : 15)) return;
  dived = dive;
  const dt = Math.min(0.045, (t - last) / 1000);
  last = t;
  if (drag) {
    const a = Math.max(-1, Math.min(1, Math.atan2(mx - ax, Math.max(my, len * 0.5))));
    om = ((a - th) / Math.max(dt, 0.008)) * 0.3; th = a;
  } else { om += (-7.5 * Math.sin(th) - 0.32 * om + 0.1 * Math.sin(t / 1300)) * dt; th += om * dt; }
  power += (want - power) * Math.min(1, dt * (want ? 5 : 16));
  const on = mx > -1e3, tgx = on ? (mx - ex) / (W * 0.4) : Math.sin(t / 1700) * 0.8 - 0.3, tgy = on ? (my - ey) / (H * 0.4) : Math.sin(t / 2300) * 0.6;
  gx += (Math.max(-1, Math.min(1, tgx)) - gx) * 0.14; gy += (Math.max(-1, Math.min(1, tgy)) - gy) * 0.14;
  if (t > nextBlink) { const k = (t - nextBlink) / 220; blink = k < 1 ? Math.sin(k * Math.PI) : 0; if (k >= 1) nextBlink = t + 2600 + ((t * 7) % 2600); }
  gaze.textContent = `x ${gx.toFixed(3)}\ny ${gy.toFixed(3)}`;
  draw(t);
}
const wake = () => { if (!raf && W && visible && !calm.matches) raf = requestAnimationFrame(loop); };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function crash() {
  if (busy || calm.matches) return;
  busy = kill.disabled = true;
  want = 0;
  hero.classList.add('dark');
  note.textContent = 'process killed';
  await wait(700);
  await new Promise<void>((r) => print(small ? 1 : 2, r));
  await wait(250);
  note.textContent = `${R - shown} rows lost`;
  want = 1; om += 1.1;
  hero.classList.remove('dark');
  busy = kill.disabled = false;
  await wait(4000);
  if (!busy) note.textContent = invite;
}

function start() {
  size();
  gx = -0.3;
  if (calm.matches) { power = 1; print(R, () => draw(0)); } else { print(small ? 2 : 3); wake(); }
  let w = canvas.clientWidth;
  new ResizeObserver(() => { if (canvas.clientWidth !== w) { w = canvas.clientWidth; size(); print(R, () => { if (calm.matches) draw(0); }); } }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e!.isIntersecting; wake(); }).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  if ('pin' in hero.dataset) {
    const scroll = () => {
      over = Math.max(0, scene.offsetHeight - innerHeight);
      dive = Math.min(1, Math.max(0, (scrollY - over) / (hero.offsetHeight - innerHeight - over)));
      hero.style.setProperty('--z', dive.toFixed(4));
      hero.toggleAttribute('data-in', dive > 0.25);
    };
    addEventListener('scroll', scroll, { passive: true });
    scroll();
  }
  const lamp = () => Math.hypot(mx - ax - Math.sin(th) * len, my - Math.cos(th) * len);
  addEventListener('pointermove', (e) => {
    if (!visible) return;
    const b = canvas.getBoundingClientRect(), was = mx;
    mx = (e.clientX - b.left) * d; my = (e.clientY - b.top) * d;
    if (my > H) { mx = -1e4; return; }
    if (!drag && was > -1e3 && lamp() < H * 0.09) om += Math.max(-0.5, Math.min(0.5, ((mx - was) / W) * 7));
    hero.style.cursor = drag ? 'grabbing' : lamp() < H * 0.1 ? 'grab' : '';
  }, { passive: true });
  hero.addEventListener('pointerdown', (e) => {
    if ((e.target as Element).closest('a, button')) return;
    const b = canvas.getBoundingClientRect();
    mx = (e.clientX - b.left) * d; my = (e.clientY - b.top) * d;
    if (lamp() < H * 0.13) { drag = true; e.preventDefault(); }
  });
  addEventListener('pointerup', (e) => { drag = false; if (e.pointerType === 'touch') mx = -1e4; });
  addEventListener('pointercancel', () => { drag = false; mx = -1e4; });
  document.documentElement.addEventListener('pointerleave', () => { mx = -1e4; });
  kill.addEventListener('click', crash);
}

// The panel under the eye shows the real log this page keeps.
const seq = document.getElementById('wal-seq')!;
const showSeq = () => { seq.textContent = `log ${String(wal.seq).padStart(4, '0')}`; };
showSeq();
wal.onAppend(showSeq);

const idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 50));
document.fonts.load('600 12px "JetBrains Mono"').catch(() => {}).then(() => idle(start));
