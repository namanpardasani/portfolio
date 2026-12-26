/** Letter widths of the condensed heading font (1000 = 1em), so any project name can be sized to fill the page. */
const W: Record<string, number> = {
  A: 428, B: 417, C: 446, D: 448, E: 376, F: 369, G: 453, H: 460, I: 202, J: 202, K: 434, L: 344, M: 553, N: 461, O: 451, P: 398, Q: 451, R: 429, S: 388, T: 380, U: 451, V: 434, W: 610, X: 415, Y: 415, Z: 383,
  a: 361, b: 377, c: 366, d: 377, e: 374, f: 279, g: 370, h: 383, i: 187, j: 181, k: 380, l: 187, m: 567, n: 383, o: 377, p: 377, q: 377, r: 283, s: 342, t: 300, u: 378, v: 372, w: 533, x: 380, y: 369, z: 343, ' ': 126,
};
export const fit = (name: string) => {
  const em = [...name].reduce((n, c) => n + (W[c] ?? 420) / 1000 - 0.02, 0);
  return `calc((min(100vw, 1600px) - 2 * var(--gutter)) / ${Math.max(em * 1.015, 2.4).toFixed(3)})`;
};
