import { blast } from './blast-core';
import { wal } from '../wal';
// name, layer (0 = tests), slot in layer
const fns: [string, number, number][] = [
  ['test_checkout', 0, 0], ['test_refund', 0, 1], ['test_search', 0, 2], ['test_login', 0, 3],
  ['checkout', 1, 0], ['refund', 1, 1], ['searchPage', 1, 2], ['login', 1, 3],
  ['chargeCard', 2, 0], ['orderTotal', 2, 1], ['findItems', 2, 2], ['session', 2, 3],
  ['roundMoney', 3, 0], ['taxRate', 3, 1], ['runQuery', 3, 2], ['hashToken', 3, 3],
];
const calls: [string, string][] = [
  ['test_checkout', 'checkout'], ['test_refund', 'refund'], ['test_search', 'searchPage'], ['test_login', 'login'],
  ['checkout', 'chargeCard'], ['checkout', 'orderTotal'], ['checkout', 'session'], ['refund', 'chargeCard'], ['searchPage', 'findItems'], ['login', 'session'],
  ['chargeCard', 'roundMoney'], ['orderTotal', 'roundMoney'], ['orderTotal', 'taxRate'], ['findItems', 'runQuery'], ['session', 'runQuery'], ['session', 'hashToken'],
];
export default function mount(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('.stage')!, svg = stage.querySelector('svg')!, box = stage.querySelector('.fns')!;
  const verdict = root.querySelector('[data-verdict]')!;
  const btn = new Map<string, HTMLButtonElement>();
  for (const [name] of fns) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = name;
    b.onclick = () => { select(name); wal.set('blast.changed', name); };
    if (name.startsWith('test_')) b.classList.add('test');
    btn.set(name, b);
    box.append(b);
  }
  svg.innerHTML = calls.map(([a, b]) => `<line data-a="${a}" data-b="${b}"/>`).join('');
  const lines = [...svg.children] as SVGLineElement[];
  function place() {
    const tall = stage.clientWidth < 560, at = new Map<string, [number, number]>();
    for (const [n, layer, slot] of fns) {
      // Wide: tests on the right, shared helpers on the left. Tall: tests on top.
      const p: [number, number] = tall ? [14.5 + slot * 23.7, 12 + layer * 25.3 + (slot % 2) * 6] : [87 - layer * 24.7, 14 + slot * 24 + (layer % 2) * 3];
      at.set(n, p);
      Object.assign(btn.get(n)!.style, { left: p[0] + '%', top: p[1] + '%' });
    }
    for (const l of lines) {
      const [x1, y1] = at.get(l.dataset.a!)!, [x2, y2] = at.get(l.dataset.b!)!;
      Object.entries({ x1, y1, x2, y2 }).forEach(([k, v]) => l.setAttribute(k, v + '%'));
    }
  }
  function select(name: string) {
    const hit = blast(name, calls);
    for (const [n, b] of btn) {
      const h = hit.get(n);
      b.dataset.hit = h ? (h.hop ? 'yes' : 'source') : 'no';
      b.style.setProperty('--s', String(h?.score ?? 0));
      b.style.setProperty('--d', (h?.hop ?? 0) * 160 + 'ms');
      b.setAttribute('aria-pressed', String(n === name));
    }
    for (const l of lines) {
      const on = hit.has(l.dataset.b!) && hit.has(l.dataset.a!);
      l.classList.toggle('on', on);
      l.style.setProperty('--d', (hit.get(l.dataset.b!)?.hop ?? 0) * 160 + 'ms');
    }
    const tests = [...hit.keys()].filter((n) => n.startsWith('test_') && n !== name);
    const others = hit.size - 1 - tests.length;
    verdict.textContent = `${name} changed. ${others} other function${others === 1 ? '' : 's'} could break. Run ${tests.length} of 4 tests${tests.length ? ': ' + tests.join(', ') : ''}.`;
  }
  new ResizeObserver(place).observe(stage);
  place();
  const saved = wal.get<string>('blast.changed');
  select(saved && btn.has(saved) ? saved : 'roundMoney');
}
