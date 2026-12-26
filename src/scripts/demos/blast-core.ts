/** Impact spreads from a changed function to its callers, losing strength at every hop. */
export const DECAY = 0.6;
export const MAX_HOPS = 4;
export function blast(start: string, calls: [caller: string, callee: string][]) {
  const hop = new Map([[start, 0]]);
  let ring = [start];
  for (let d = 1; d <= MAX_HOPS && ring.length; d++) {
    ring = [...new Set(ring.flatMap((f) => calls.filter(([, to]) => to === f).map(([from]) => from)))].filter((f) => !hop.has(f));
    ring.forEach((f) => hop.set(f, d));
  }
  return new Map([...hop].map(([f, d]) => [f, { hop: d, score: DECAY ** d }]));
}
