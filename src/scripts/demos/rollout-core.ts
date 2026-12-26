/** The same MurmurHash3 bucketing FlagForge uses: hash(flag:user) into 10,000 buckets. */
export function murmur3(input: string, seed = 0): number {
  const b = new TextEncoder().encode(input);
  const rot = (x: number, r: number) => (x << r) | (x >>> (32 - r));
  const mix = (k: number) => Math.imul(rot(Math.imul(k, 0xcc9e2d51), 15), 0x1b873593);
  let h = seed;
  const n = b.length & ~3;
  for (let i = 0; i < n; i += 4) h = (Math.imul(rot(h ^ mix(b[i]! | (b[i + 1]! << 8) | (b[i + 2]! << 16) | (b[i + 3]! << 24)), 13), 5) + 0xe6546b64) | 0;
  let k = 0;
  for (let i = b.length - 1; i >= n; i--) k = (k << 8) | b[i]!;
  if (b.length > n) h ^= mix(k);
  h ^= b.length;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
export const bucketFor = (flag: string, user: string) => murmur3(`${flag}:${user}`) % 10000;
