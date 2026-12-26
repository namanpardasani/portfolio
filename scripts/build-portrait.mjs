// Turns references/photo.png into a grid of brightness levels (base 32, one character per cell) for the hero.
// With no photo, draws an "NP" monogram. Run: npm run portrait
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const COLS = 220;
const photo = ['png', 'jpg', 'jpeg', 'webp'].map((e) => `references/photo.${e}`).find(existsSync);
// For a new photo, change these three: the part to use, an outline of the person (source pixels), and one eye.
const crop = { left: 130, top: 22, width: 690, height: 512 };
const outline = 'M308 262 L300 215 L299 175 L312 140 L330 106 L352 78 L400 57 L450 53 L510 67 L552 94 L577 125 L579 152 L571 200 L564 238 L563 280 L554 318 L546 362 L552 388 L612 424 L735 450 L790 500 L825 522 L825 540 L140 540 L180 492 L250 452 L345 412 L352 380 L336 322 L316 300 Z';
const eye = [(505 - crop.left) / crop.width, (242 - crop.top) / crop.height];
const ROWS = Math.round((COLS * 0.6 * crop.height) / crop.width); // a character cell is 0.6 as wide as it is tall
const size = { width: COLS, height: ROWS, fit: 'fill' };

let cells;
if (photo) {
  const m = await sharp(photo).metadata();
  const shape = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${m.width}" height="${m.height}"><rect width="100%" height="100%"/><path d="${outline}" fill="#fff"/></svg>`)).png().toBuffer();
  const mask = await sharp(shape).extract(crop).blur(1.6).resize(size).greyscale().raw().toBuffer();
  const cut = await sharp(photo).removeAlpha().extract(crop).greyscale().toBuffer();
  const px = await sharp(cut).resize({ ...size, kernel: 'lanczos3' }).sharpen({ sigma: 1.1, m1: 1.4, m2: 3 }).greyscale().raw().toBuffer();
  cells = Array.from(px, (p, i) => {
    const y = Math.floor(i / COLS) / ROWS;
    const v = Math.max(0, Math.min(1, (p / 255 - 0.1) / 0.62)) ** 1.35 * (y > 0.76 ? 0.6 : 1);
    return (v * 0.965 + 0.035) * (mask[i] / 255) * Math.min(1, (1 - y) / 0.16);
  });
} else {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="690" height="512"><rect width="100%" height="100%"/><path d="M110 430V90h70l90 190V90h65v340h-70l-90-190v190zM380 430V90h120a100 100 0 0 1 0 200h-50v140zm70-200h45a40 40 0 0 0 0-80h-45z" fill="#fff"/></svg>';
  cells = Array.from(await sharp(Buffer.from(svg)).blur(2).resize(size).greyscale().raw().toBuffer(), (p) => (p / 255) * 0.85);
}
const levels = cells.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 31).toString(32)).join('');
await writeFile('src/data/portrait.json', JSON.stringify({ kind: photo ? 'photo' : 'monogram', cols: COLS, rows: ROWS, eye, levels }));
console.log(photo ? `portrait from ${photo}` : 'no photo found: NP monogram', `${COLS}x${ROWS}`, `${(levels.length / 1024).toFixed(1)} KB`);
