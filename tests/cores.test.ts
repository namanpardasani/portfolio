import test from 'node:test';
import assert from 'node:assert/strict';
import { Raft } from '../src/scripts/demos/raft-core.ts';
import { bucketFor, murmur3 } from '../src/scripts/demos/rollout-core.ts';
import { blast } from '../src/scripts/demos/blast-core.ts';

const seeded = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };

test('raft: random kills over 300 seeds never lose an acknowledged write', () => {
  let acked = 0, kills = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const rnd = seeded(seed), r = new Raft(5, rnd);
    for (let t = 0; t < 2500; t++) {
      r.step(16);
      if (rnd() < 0.012) {
        const n = r.nodes[Math.floor(rnd() * 5)]!;
        if (n.up) { r.kill(n.id); kills++; } else r.start(n.id);
      }
      assert.equal(r.lost(), 0, `seed ${seed} step ${t}`);
      const terms = r.nodes.filter((n) => n.up && n.state === 'leader').map((n) => n.term);
      assert.equal(new Set(terms).size, terms.length, 'one leader per term');
    }
    acked += r.acked.size;
  }
  console.log(`${kills} kills, ${acked} acknowledged writes, 0 lost`);
  assert.ok(acked > 5000);
});
test('raft: no majority means no new acknowledgements, and it recovers', () => {
  const r = new Raft(5, seeded(7));
  const run = (ms: number) => { for (let i = 0; i < ms / 16; i++) r.step(16); };
  run(6000); assert.ok(r.leader);
  r.kill(r.leader!.id); r.kill(r.nodes.find((n) => n.up)!.id); r.kill(r.nodes.find((n) => n.up)!.id);
  run(400); const before = r.acked.size;
  run(8000); assert.equal(r.acked.size, before);
  r.nodes.filter((n) => !n.up).forEach((n) => r.start(n.id));
  run(8000); assert.ok(r.acked.size > before); assert.equal(r.lost(), 0);
});
test('rollout: murmur3 vectors, and raising the percentage only adds users', () => {
  assert.equal(murmur3(''), 0);
  assert.equal(murmur3('hello'), 0x248bfa47);
  assert.equal(murmur3('hello, world'), 0x149bbb7f);
  const on = (p: number) => Array.from({ length: 100 }, (_, i) => i).filter((i) => bucketFor('f', `u${i}`) < p * 100);
  for (let p = 1; p <= 100; p++) { const now = new Set(on(p)); assert.ok(on(p - 1).every((u) => now.has(u))); }
  assert.equal(on(100).length, 100);
});
test('blast: only callers are affected, decaying per hop', () => {
  const b = blast('c', [['a', 'b'], ['b', 'c'], ['c', 'd']]);
  assert.deepEqual([...b.keys()], ['c', 'b', 'a']);
  assert.equal(b.get('a')!.score, 0.36);
});
