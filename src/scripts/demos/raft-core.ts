/** A small Raft: elections, log replication and commit by majority. Fixed membership, no snapshots. */
interface Entry { t: number; v: number }
type Msg = { from: number; to: number; sent: number; at: number; term: number } & (
  | { k: 'vote?'; lastI: number; lastT: number }
  | { k: 'vote'; ok: boolean }
  | { k: 'append'; prevI: number; prevT: number; entries: Entry[]; commit: number }
  | { k: 'ack'; ok: boolean; match: number }
);
type Body = Msg extends infer M ? (M extends Msg ? Omit<M, 'from' | 'to' | 'sent' | 'at' | 'term'> : never) : never;
export interface RaftNode {
  id: number; up: boolean; state: 'follower' | 'candidate' | 'leader';
  term: number; voted: number | null; log: Entry[]; // these three survive a crash
  commit: number; votes: Set<number>; next: number[]; match: number[]; deadline: number; beat: number;
}

export class Raft {
  now = 0;
  msgs: Msg[] = [];
  nodes: RaftNode[];
  acked = new Set<number>();
  private lastV = 0;
  private nextWrite = 0;
  private rnd: () => number;
  private log: (s: string) => void;
  constructor(n: number, rnd: () => number = Math.random, log: (s: string) => void = () => {}) {
    this.rnd = rnd;
    this.log = log;
    this.nodes = Array.from({ length: n }, (_, id) => ({
      id, up: true, state: 'follower' as const, term: 0, voted: null, log: [], commit: 0,
      votes: new Set<number>(), next: [], match: [], deadline: this.timeout() * (id ? 1 : 0.3), beat: 0,
    }));
  }
  private timeout() { return this.now + 1000 + this.rnd() * 1000; }
  get majority() { return (this.nodes.length >> 1) + 1; }
  get leader() {
    return this.nodes.filter((n) => n.up && n.state === 'leader').sort((a, b) => b.term - a.term)[0];
  }
  get hasQuorum() { return this.nodes.filter((n) => n.up).length >= this.majority; }
  /** Acknowledged writes missing from the current leader. Raft promises this is always 0. */
  lost() {
    const l = this.leader;
    if (!l) return 0;
    const have = new Set(l.log.map((e) => e.v));
    let n = 0;
    for (const v of this.acked) if (!have.has(v)) n++;
    return n;
  }
  kill(id: number) {
    const n = this.nodes[id]!;
    this.log(`kill -9 node ${id + 1}${n.state === 'leader' ? ' (the leader)' : ''}`);
    Object.assign(n, { up: false, state: 'follower', commit: 0 });
    n.votes.clear();
  }
  start(id: number) {
    const n = this.nodes[id]!;
    n.up = true;
    n.deadline = this.timeout();
    this.log(`node ${id + 1} restarted, replayed ${n.log.length} records from its log`);
  }
  private send(from: RaftNode, to: number, body: Body) {
    this.msgs.push({ from: from.id, to, sent: this.now, at: this.now + 90 + this.rnd() * 130, term: from.term, ...body } as Msg);
  }
  private others(n: RaftNode, f: (id: number) => void) { for (const o of this.nodes) if (o !== n) f(o.id); }
  private append(l: RaftNode, to: number) {
    const prevI = l.next[to]! - 1;
    this.send(l, to, { k: 'append', prevI, prevT: l.log[prevI - 1]?.t ?? 0, entries: l.log.slice(prevI), commit: l.commit });
  }
  step(dt: number) {
    this.now += dt;
    const due = this.msgs.filter((m) => m.at <= this.now).sort((a, b) => a.at - b.at);
    this.msgs = this.msgs.filter((m) => m.at > this.now);
    for (const m of due) if (this.nodes[m.to]!.up) this.receive(this.nodes[m.to]!, m);
    for (const n of this.nodes) {
      if (!n.up) continue;
      if (n.state === 'leader') {
        if (this.now >= n.beat) { n.beat = this.now + 340; this.others(n, (id) => this.append(n, id)); }
      } else if (this.now >= n.deadline) {
        n.state = 'candidate';
        n.term++;
        n.voted = n.id;
        n.votes = new Set([n.id]);
        n.deadline = this.timeout();
        this.log(`node ${n.id + 1} heard no leader, asks for votes in term ${n.term}`);
        this.others(n, (id) => this.send(n, id, { k: 'vote?', lastI: n.log.length, lastT: n.log.at(-1)?.t ?? 0 }));
      }
    }
    const l = this.leader;
    if (l && this.now >= this.nextWrite) {
      this.nextWrite = this.now + 420;
      l.log.push({ t: l.term, v: ++this.lastV });
    }
  }
  private receive(n: RaftNode, m: Msg) {
    if (m.term > n.term) { n.term = m.term; n.voted = null; n.state = 'follower'; }
    switch (m.k) {
      case 'vote?': {
        const myT = n.log.at(-1)?.t ?? 0;
        const fresh = m.lastT > myT || (m.lastT === myT && m.lastI >= n.log.length);
        const ok = m.term === n.term && fresh && (n.voted === null || n.voted === m.from);
        if (ok) { n.voted = m.from; n.deadline = this.timeout(); }
        this.send(n, m.from, { k: 'vote', ok });
        break;
      }
      case 'vote':
        if (n.state !== 'candidate' || m.term !== n.term || !m.ok) break;
        n.votes.add(m.from);
        if (n.votes.size >= this.majority) {
          n.state = 'leader';
          n.next = this.nodes.map(() => n.log.length + 1);
          n.match = this.nodes.map(() => 0);
          n.beat = 0;
          this.log(`node ${n.id + 1} won term ${n.term} with ${n.votes.size} votes`);
        }
        break;
      case 'append': {
        if (m.term < n.term) { this.send(n, m.from, { k: 'ack', ok: false, match: 0 }); break; }
        n.state = 'follower';
        n.deadline = this.timeout();
        if (m.prevI && n.log[m.prevI - 1]?.t !== m.prevT) { this.send(n, m.from, { k: 'ack', ok: false, match: 0 }); break; }
        m.entries.forEach((e, i) => {
          const at = m.prevI + i;
          if (n.log[at]?.t !== e.t) { n.log.length = at; n.log.push(e); }
        });
        n.commit = Math.max(n.commit, Math.min(m.commit, m.prevI + m.entries.length));
        this.send(n, m.from, { k: 'ack', ok: true, match: m.prevI + m.entries.length });
        break;
      }
      case 'ack': {
        if (n.state !== 'leader' || m.term !== n.term) break;
        if (!m.ok) { n.next[m.from] = Math.max(1, n.next[m.from]! - 5); break; }
        n.match[m.from] = Math.max(n.match[m.from]!, m.match);
        n.next[m.from] = n.match[m.from]! + 1;
        for (let i = n.log.length; i > n.commit && n.log[i - 1]!.t === n.term; i--) {
          if (n.match.filter((x) => x >= i).length + 1 < this.majority) continue;
          for (let j = n.commit; j < i; j++) this.acked.add(n.log[j]!.v);
          n.commit = i;
          break;
        }
      }
    }
  }
}
