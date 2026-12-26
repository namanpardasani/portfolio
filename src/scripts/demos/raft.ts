import { Raft } from './raft-core';
import { wal } from '../wal';

export default function mount(root: HTMLElement) {
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const stage = $('.stage'), canvas = $<HTMLCanvasElement>('canvas'), ctx = canvas.getContext('2d')!;
  const events = $('.events'), acked = $('[data-acked]'), lost = $('[data-lost]'), term = $('[data-term]');
  let kills = wal.get<number>('raft.kills') ?? 0;
  const raft = new Raft(5, Math.random, (s) => {
    const li = document.createElement('li');
    li.textContent = s;
    events.prepend(li);
    while (events.children.length > 5) events.lastChild!.remove();
  });
  const pos = raft.nodes.map((_, i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; return [50 + Math.cos(a) * 36, 42 + Math.sin(a) * 31] as const; });
  const toggle = (id: number) => {
    if (raft.nodes[id]!.up) { raft.kill(id); wal.set('raft.kills', ++kills); } else raft.start(id);
    paint();
  };
  const buttons = raft.nodes.map((n) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<strong>node ${n.id + 1}</strong><span></span><small></small>`;
    b.style.cssText = `left:${pos[n.id]![0]}%;top:${pos[n.id]![1]}%`;
    b.onclick = () => toggle(n.id);
    $('.nodes').append(b);
    return b;
  });
  $('[data-kill]').onclick = () => { if (raft.leader) toggle(raft.leader.id); };
  $('[data-revive]').onclick = () => { raft.nodes.forEach((n) => { if (!n.up) raft.start(n.id); }); paint(); };

  function paint() {
    const l = raft.leader;
    raft.nodes.forEach((n, i) => {
      const b = buttons[i]!, state = !n.up ? 'dead' : n === l ? 'leader' : n.state === 'candidate' ? 'asking' : 'follower';
      if (b.dataset.state !== state) { b.dataset.state = state; b.children[1]!.textContent = state; b.setAttribute('aria-label', `node ${i + 1}, ${state}. ${n.up ? 'Kill' : 'Restart'}`); }
      b.children[2]!.textContent = `log ${n.log.length}`;
    });
    acked.textContent = raft.acked.size.toLocaleString('en');
    lost.textContent = String(raft.lost());
    term.textContent = String(Math.max(...raft.nodes.map((n) => n.term)));
    root.toggleAttribute('data-halted', !raft.hasQuorum);
  }
  let w = 0, h = 0;
  const size = () => {
    const dpr = Math.min(devicePixelRatio, 2);
    w = stage.clientWidth; h = stage.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  new ResizeObserver(size).observe(stage);
  const xy = (i: number) => [(pos[i]![0] / 100) * w, (pos[i]![1] / 100) * h] as const;
  function lines() {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgb(77 159 255 / .3)';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) for (let j = 0; j < i; j++) if (raft.nodes[i]!.up && raft.nodes[j]!.up) { ctx.moveTo(...xy(i)); ctx.lineTo(...xy(j)); }
    ctx.stroke();
    for (const m of raft.msgs) {
      const t = (raft.now - m.sent) / (m.at - m.sent), [ax, ay] = xy(m.from), [bx, by] = xy(m.to);
      const vote = m.k === 'vote' || m.k === 'vote?', data = m.k === 'append' && m.entries.length > 0;
      ctx.fillStyle = vote ? '#f3efe8' : data ? '#ffb454' : 'rgb(111 211 238 / .6)';
      ctx.beginPath();
      ctx.arc(ax + (bx - ax) * t, ay + (by - ay) * t, vote || data ? 4.5 : 2.5, 0, 7);
      ctx.fill();
      ctx.globalAlpha = 0.18; ctx.beginPath(); ctx.arc(ax + (bx - ax) * t, ay + (by - ay) * t, vote || data ? 13 : 7, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    }
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = 0, seen = false, raf = 0, painted = 0;
  const frame = (t: number) => {
    raf = seen && !document.hidden ? requestAnimationFrame(frame) : 0;
    raft.step(Math.min(50, t - last));
    last = t;
    if (!calm) lines();
    if (t - painted > 120) { painted = t; paint(); }
  };
  const wake = () => { if (!raf && seen) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  new IntersectionObserver(([e]) => { seen = e!.isIntersecting; wake(); }).observe(stage);
  document.addEventListener('visibilitychange', wake);
  size();
  paint();
}
