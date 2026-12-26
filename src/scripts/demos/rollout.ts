import { bucketFor } from './rollout-core';
import { wal } from '../wal';
export default function mount(root: HTMLElement) {
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const range = $<HTMLInputElement>('[data-range]'), hash = $<HTMLInputElement>('[data-hash]');
  const s = { pct: 20, hash: true, ...wal.get<{ pct: number; hash: boolean }>('rollout') };
  range.value = String(s.pct);
  hash.checked = s.hash;
  const users = Array.from({ length: 100 }, (_, i) => {
    const el = document.createElement('i'), bucket = bucketFor('new-checkout', `user-${i}`);
    el.title = `user-${i}: bucket ${bucket}`;
    $('.users').append(el);
    return { el, bucket, on: false };
  });
  let flips = 0, prev = 0;
  function paint(first = false) {
    const pct = Number(range.value), up = pct >= prev;
    let on = 0, lost = 0;
    for (const u of users) {
      const now = hash.checked ? u.bucket < pct * 100 : Math.random() * 100 < pct;
      if (!first && u.on && !now && up) lost++;
      u.on = now;
      u.el.className = now ? 'on' : '';
      if (now) on++;
    }
    flips += lost;
    prev = pct;
    $('[data-pct]').textContent = pct + '%';
    root.toggleAttribute('data-bad', flips > 0);
    $('[data-verdict]').textContent = `${on} of 100 users have it. ` + (hash.checked ? 'Nobody loses it as the rollout grows.' : flips ? `${flips} times, someone lost it while the rollout was growing.` : 'Now drag the slider up slowly.');
  }
  range.oninput = () => paint();
  range.onchange = () => wal.set('rollout', { pct: Number(range.value), hash: hash.checked });
  hash.onchange = () => { flips = 0; paint(true); wal.set('rollout', { pct: Number(range.value), hash: hash.checked }); };
  paint(true);
}
