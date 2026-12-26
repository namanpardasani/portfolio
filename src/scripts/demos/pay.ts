import { wal } from '../wal';
interface S { order: number; taps: number; charges: number; idem: boolean }

export default function mount(root: HTMLElement) {
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  // Restored from the page's own log, so the ledger survives a crash or a closed tab.
  const s: S = { order: 1, taps: 0, charges: 0, idem: true, ...wal.get<S>('pay') };
  const box = $('.requests'), idem = $<HTMLInputElement>('[data-idem]'), verdict = $('[data-verdict]');
  idem.checked = s.idem;
  const money = (n: number) => '₹' + (n * 500).toLocaleString('en-IN');
  function paint() {
    $('[data-order]').textContent = String(s.order);
    $('[data-debit]').textContent = $('[data-credit]').textContent = money(s.charges);
    const bad = s.charges > 1;
    root.toggleAttribute('data-bad', bad);
    verdict.textContent = !s.taps ? 'Waiting for the first tap.'
      : bad ? `${s.taps} taps, charged ${s.charges} times. The books still balance, and the customer is furious.`
      : s.taps === 1 ? '1 tap, charged once.' : `${s.taps} taps, charged once. Debits equal credits.`;
  }
  function chip(text: string, ok: boolean) {
    const el = document.createElement('span');
    el.textContent = text;
    el.className = ok ? 'ok' : 'dup';
    box.prepend(el);
    while (box.children.length > 9) box.lastChild!.remove();
  }
  const save = () => { wal.set('pay', { ...s }); paint(); };
  $('[data-pay]').onclick = () => {
    s.taps++;
    const fresh = !s.idem || s.charges === 0;
    if (fresh) s.charges++;
    chip(fresh ? `#${s.taps} charged ₹500` : `#${s.taps} same key, same answer`, fresh);
    save();
  };
  const reset = () => { s.order++; s.taps = s.charges = 0; box.replaceChildren(); save(); };
  $('[data-new]').onclick = reset;
  idem.onchange = () => { s.idem = idem.checked; reset(); };
  paint();
}
