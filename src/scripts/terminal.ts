import { profile, links, projects, skills, about, site } from '../data/site';
import { wal } from './wal';

const dialog = document.getElementById('terminal') as HTMLDialogElement;
const out = dialog.querySelector('.out') as HTMLElement;
const input = dialog.querySelector('input')!;
const history: string[] = [];
let at = 0;

type Line = string | { text: string; href: string };
function print(line: Line, cls = '') {
  const p = document.createElement('p');
  p.className = cls;
  if (typeof line === 'string') p.textContent = line;
  else { const a = document.createElement('a'); a.href = line.href; a.textContent = line.text; p.append(a); }
  out.append(p);
}
const go = (href: string) => { print(`opening ${href}`); setTimeout(() => (location.href = href), 250); };
const help: [string, string][] = [
  ['whoami', 'who built this'], ['projects', 'the four systems'], ['open <project>', projects.map((p) => p.slug).join(', ')],
  ['skills', 'cat skills.json'], ['resume', 'open the PDF'], ['contact', 'email and profiles'], ['github', 'open GitHub'], ['linkedin', 'open LinkedIn'], ['leetcode', 'open LeetCode'],
  ['wal', "show this page's write-ahead log"], ['kill -9 site', 'crash this page'], ['source', 'code of this website'], ['clear', 'clear the screen'],
];
const commands: Record<string, (arg: string) => void> = {
  help: () => help.forEach(([c, d]) => print(c.padEnd(16) + d)),
  whoami: () => { print(`${profile.firstName} ${profile.lastName}. ${profile.role}`); print(about[1]!); },
  projects: () => projects.forEach((p, i) => print({ text: `${String(i + 1).padStart(2, '0')}  ${p.name.padEnd(11)}${p.tagline}`, href: `/projects/${p.slug}` })),
  open: (a) => { const p = projects.find((x) => x.slug === a.toLowerCase()); p ? go(`/projects/${p.slug}`) : print(`no such project: ${a || '(empty)'}. Try: ${projects.map((x) => x.slug).join(', ')}`, 'err'); },
  skills: () => Object.entries(skills).forEach(([k, v]) => print(`${k}: ${v.join(', ')}`)),
  resume: () => go(profile.resume),
  contact: () => { print({ text: profile.email, href: `mailto:${profile.email}` }); Object.values(links).forEach((l) => print({ text: l, href: l })); },
  github: () => go(links.github), linkedin: () => go(links.linkedin), leetcode: () => go(links.leetcode), source: () => go(site.source),
  wal: () => { print(`${wal.records.length} records, stored only in your browser`); wal.records.slice(-12).forEach((r) => print(`${String(r.seq).padStart(4, '0')}  ${r.key}  ${JSON.stringify(r.value)}`)); },
  kill: () => { dialog.close(); document.dispatchEvent(new Event('site:kill')); },
  clear: () => out.replaceChildren(),
  exit: () => dialog.close(),
  ls: () => commands.projects!(''),
  sudo: (a) => {
    if (a.toLowerCase() !== 'hire naman') return print('naman is not in the sudoers file. Try: sudo hire naman', 'err');
    ['[sudo] password for recruiter: ********', 'checking for lost writes... 0', 'checking for double charges... 0', 'permission granted.'].forEach((l, i) => setTimeout(() => { print(l, i === 3 ? 'ok' : ''); out.scrollTop = 1e6; }, i * 380));
    setTimeout(() => { print({ text: `write the offer: ${profile.email}`, href: `mailto:${profile.email}?subject=${encodeURIComponent('sudo hire naman')}` }); out.scrollTop = 1e6; }, 1600);
  },
};
function run(raw: string) {
  const text = raw.trim();
  print(`$ ${text}`, 'cmd');
  if (!text) return;
  history.push(text);
  at = history.length;
  const [name = '', ...rest] = text.split(/\s+/);
  const f = Object.hasOwn(commands, name.toLowerCase()) ? commands[name.toLowerCase()] : undefined;
  f ? f(rest.join(' ')) : print(`command not found: ${name}. Type help.`, 'err');
  out.scrollTop = 1e6;
}
dialog.querySelector('form')!.addEventListener('submit', (e) => { e.preventDefault(); run(input.value); input.value = ''; });
dialog.querySelectorAll<HTMLButtonElement>('[data-run]').forEach((b) => b.addEventListener('click', () => run(b.dataset.run!)));
dialog.querySelector('[data-close]')!.addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
input.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault();
    at = Math.max(0, Math.min(history.length, at + (e.key === 'ArrowUp' ? -1 : 1)));
    input.value = history[at] ?? '';
  } else if (e.key === 'Tab' && input.value) {
    const all = [...Object.keys(commands), ...projects.map((p) => 'open ' + p.slug), 'sudo hire naman', 'kill -9 site'];
    const hit = all.find((c) => c.startsWith(input.value) && c !== input.value);
    if (hit) { e.preventDefault(); input.value = hit; }
  }
});
export function open() {
  if (dialog.open) return;
  if (!out.children.length) print('Type help, or press Tab to complete.');
  dialog.showModal();
  input.focus();
}
