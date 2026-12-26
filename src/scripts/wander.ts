/** A looping route for one little cursor: glide to a point, rest there, move on. In SVG animateMotion terms. */
export function wander(stops: number[][]) {
  const n = stops.length, next = (i: number) => stops[(i + 1) % n]!;
  const lens = stops.map((a, i) => Math.hypot(next(i)[0]! - a[0]!, next(i)[1]! - a[1]!));
  const all = lens.reduce((a, b) => a + b, 0);
  const keys: number[] = [], times: number[] = [];
  let run = 0;
  for (let i = 0; i < n; i++) { keys.push(run, run); times.push(i / n, (i + 0.55) / n); run = Math.min(1, run + lens[i]! / all); }
  const list = (a: number[]) => [...a, 1].map((v) => v.toFixed(3)).join(';');
  return { path: 'M' + [...stops, stops[0]!].map((p) => p.map((v) => v.toFixed(0)).join(' ')).join('L'), keys: list(keys), times: list(times), splines: Array(n * 2).fill('.3 0 .2 1').join(';') };
}
