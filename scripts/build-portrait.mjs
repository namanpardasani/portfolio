// Turns references/photo.jpg into a grid of brightness levels (0-f) for the hero.
// With no photo, draws an extruded "NP" monogram. Run: npm run portrait
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';

const COLS = 120;
const ROWS = 72; // character cells are 0.6 as wide as tall, so 120x72 is square
const photo = ['jpg', 'jpeg', 'png', 'webp'].map((e) => `references/photo.${e}`).find(existsSync);

async function fromPhoto(file) {
  const { default: sharp } = await import('sharp');
  const square = await sharp(file).rotate().resize(720, 720, { fit: 'cover', position: 'attention' }).toBuffer();
  const { data } = await sharp(square)
    .resize(COLS, ROWS, { fit: 'fill' })
    .greyscale().normalise({ lower: 2, upper: 98 }).sharpen()
    .raw().toBuffer({ resolveWithObject: true });
  return Array.from(data, (px, i) => {
    // Fade the corners so the portrait sits in the dark instead of in a box.
    const x = ((i % COLS) + 0.5) / COLS - 0.5;
    const y = (Math.floor(i / COLS) + 0.5) / ROWS - 0.5;
    const fade = Math.min(1, Math.max(0, (0.62 - Math.hypot(x, y * 0.9)) / 0.16));
    return (px / 255) ** 1.15 * fade;
  });
}

function monogram() {
  const D = 0.085;
  const inN = (x, y) => {
    if (x < 0.05 || x > 0.44 || y < 0.2 || y > 0.76) return false;
    const c = 0.05 + ((y - 0.2) / 0.56) * 0.27;
    return x < 0.15 || x > 0.34 || (x > c && x < c + 0.12);
  };
  const inP = (x, y) => {
    if (x < 0.5 || y < 0.2 || y > 0.76) return false;
    if (x < 0.6) return true;
    const bowl = (r) => (x < 0.71 ? Math.abs(y - 0.38) < r : Math.hypot(x - 0.71, y - 0.38) < r);
    return bowl(0.18) && !bowl(0.085);
  };
  const front = (x, y) => inN(x, y) || inP(x, y);
  const shade = (x, y) => {
    if (front(x, y)) return 0.62 + 0.38 * Math.max(0, 1 - Math.hypot(x - 0.85, y - 0.15) / 1.0);
    for (let t = 0.04; t <= 1; t += 0.04) if (front(x - D * t, y - D * t)) return 0.27 - 0.17 * t;
    return 0;
  };
  const S = 4;
  return Array.from({ length: COLS * ROWS }, (_, i) => {
    let sum = 0;
    for (let k = 0; k < S * S; k++)
      sum += shade(((i % COLS) + ((k % S) + 0.5) / S) / COLS, (Math.floor(i / COLS) + (Math.floor(k / S) + 0.5) / S) / ROWS + 0.08);
    return sum / (S * S);
  });
}

const cells = photo ? await fromPhoto(photo) : monogram();
const levels = cells.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 15).toString(16)).join('');
await writeFile('src/data/portrait.json', JSON.stringify({ kind: photo ? 'photo' : 'monogram', cols: COLS, rows: ROWS, levels }));
console.log(photo ? `portrait from ${photo}` : 'no photo found: NP monogram', `${(levels.length / 1024).toFixed(1)} KB`);
