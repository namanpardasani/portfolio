/**
 * A real write-ahead log for this website, kept in the visitor's own browser.
 * Each record is one line: seq crc32 key json. State is rebuilt by replaying it.
 * Every record holds the full value for its key, so compaction keeps the newest per key.
 */
export interface Rec { seq: number; key: string; value: unknown }
interface Store { getItem(k: string): string | null; setItem(k: string, v: string): void }

const FILE = 'naman.wal';
const COMPACT_AT = 200;

export function crc32(s: string): string {
  let c = ~0;
  for (const byte of new TextEncoder().encode(s)) {
    c ^= byte;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (~c >>> 0).toString(16).padStart(8, '0');
}
const encode = (r: Rec) => {
  const body = `${r.seq} ${r.key} ${JSON.stringify(r.value)}`;
  return `${crc32(body)} ${body}\n`;
};
function decode(line: string): Rec | null {
  const m = /^([0-9a-f]{8}) ((\d+) (\S+) (.*))$/.exec(line);
  if (!m || crc32(m[2]!) !== m[1]) return null;
  return { seq: Number(m[3]), key: m[4]!, value: JSON.parse(m[5]!) };
}

export class Wal {
  records: Rec[] = [];
  /** Bytes of damaged tail thrown away during recovery. */
  torn = 0;
  private state = new Map<string, unknown>();
  private listeners = new Set<(r: Rec) => void>();
  private store: Store | null;
  constructor(store: Store | null) {
    this.store = store;
    const text = this.read();
    let good = 0;
    while (good < text.length) {
      const end = text.indexOf('\n', good);
      const rec = end < 0 ? null : decode(text.slice(good, end));
      if (!rec) break;
      this.records.push(rec);
      this.state.set(rec.key, rec.value);
      good = end + 1;
    }
    this.torn = text.length - good;
    if (this.torn) this.write(text.slice(0, good));
  }
  private read() { try { return this.store?.getItem(FILE) ?? ''; } catch { return ''; } }
  private write(s: string) { try { this.store?.setItem(FILE, s); } catch { /* storage full or blocked: keep running from memory */ } }
  get seq() { return this.records.at(-1)?.seq ?? 0; }
  get<T>(key: string): T | undefined { return this.state.get(key) as T | undefined; }
  set(key: string, value: unknown) {
    const rec = { seq: this.seq + 1, key, value };
    this.records.push(rec);
    this.state.set(key, value);
    if (this.records.length > COMPACT_AT) {
      const last = new Map(this.records.map((r) => [r.key, r]));
      this.records = [...last.values()].sort((a, b) => a.seq - b.seq);
      this.write(this.records.map(encode).join(''));
    } else this.write(this.read() + encode(rec));
    this.listeners.forEach((f) => f(rec));
  }
  onAppend(f: (r: Rec) => void) { this.listeners.add(f); }
  /** Crash in the middle of an append: only part of a record reaches storage. */
  tear() {
    const line = encode({ seq: this.seq + 1, key: 'unfinished', value: 'this write never completed' });
    this.write(this.read() + line.slice(0, Math.floor(line.length / 2)));
  }
}
const storage = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };
export const wal = new Wal(typeof document === 'undefined' ? null : storage());
