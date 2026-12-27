/**
 * THE ONLY FILE YOU NEED TO EDIT.
 * Every word, link, number and project on the site comes from here.
 * To update the resume, replace public/resume.pdf.
 */

export interface Metric {
  /** Shown large. Include units, e.g. "25 ms". */
  value: string;
  label: string;
}

/** A box in the architecture drawing, placed on a grid: at = [column, row], from 0. */
export interface DiagramNode {
  id: string;
  label: string;
  /** Small second line, shown on wide screens. Keep it to 21 characters. */
  sub?: string;
  at: [number, number];
  /** Draws the box in amber: the heart of the system. */
  key?: boolean;
}
export interface Diagram {
  cols: number;
  rows: number;
  nodes: DiagramNode[];
  edges: [from: string, to: string][];
  caption: string;
}
/** The longer story, shown on the project's own page. */
export interface Study {
  summary: string;
  decisions: { title: string; body: string }[];
  testing: string[];
  bugs: { title: string; symptom: string; cause: string; fix: string }[];
  limits: string[];
}

export interface Project {
  slug: string;
  name: string;
  tagline: string;
  /** One plain-English sentence, readable without a technical background. Shown first on the home page. */
  plain: string;
  /** A few words for the timeline. */
  short: string;
  /** Three numbers for the home page, with plain labels. */
  highlights: Metric[];
  /** One line: what goes wrong without this project. */
  problem: string;
  date: string;
  built: string[];
  metrics: Metric[];
  tech: string[];
  links: { github: string; demo?: string; demoNote?: string };
  /** Optional. Describes the project's picture, which goes in src/assets/shots/<slug>.webp */
  shot?: { alt: string };
  diagram: Diagram;
  study: Study;
}

export const site = {
  url: 'https://namanpardasani.vercel.app',
  title: 'Naman Pardasani | Software Engineer · B.Tech CSE, Manipal University Jaipur',
  description:
    'Portfolio of Naman Pardasani, a B.Tech Computer Science student at Manipal University Jaipur who builds full-stack apps, AI tools and reliable backend systems. Open to software engineering and AI internships.',
  /** Paste the code from Google Search Console here (only the content value). */
  googleVerification: '',
  source: 'https://github.com/namanpardasani/portfolio',
};

export const profile = {
  firstName: 'Naman',
  lastName: 'Pardasani',
  greeting: "Hey, I'm",
  tagline: 'I build software that works, and keeps working.',
  role: 'B.Tech Computer Science student at Manipal University Jaipur (CGPA 9.0). I build full-stack apps, AI tools and reliable backend systems, and I love learning how things work under the hood.',
  availability: 'Open to software engineering & AI internships',
  location: 'Jaipur, India',
  timeZone: 'Asia/Kolkata',
  email: 'pardasaninaman@gmail.com',
  resume: '/resume.pdf',
};

/** Email links open Gmail in a new tab, because mailto: does nothing on a laptop without a mail app. On phones main.ts opens the mail app instead. */
export const gmail = `https://mail.google.com/mail/?view=cm&fs=1&to=${profile.email}`;

export const links = {
  github: 'https://github.com/namanpardasani',
  linkedin: 'https://www.linkedin.com/in/naman-pardasani-43b21634a/',
  leetcode: 'https://leetcode.com/u/Naman_Pardasani/',
};

export const nav = [
  { label: 'About', href: '/#about' },
  { label: 'Projects', href: '/#projects' },
  { label: 'Skills', href: '/#skills' },
  { label: 'Contact', href: '/#contact' },
];

/** About me, one paragraph per line. */
export const about = [
  "I'm a third-year Computer Science student at Manipal University Jaipur. I like building things people can actually use, and I can't help wondering what goes on underneath them. That's how I ended up making a tool that explains codebases, a feature flag platform, a payments backend and a database of my own.",
  'I learn by building the real thing, then testing it hard until something breaks. Working out why it broke, and fixing it properly, is the part I enjoy most.',
  "I'm looking for software engineering and AI internships. Whether it's web, backend or something new to me, I'm happy anywhere I can learn from good people and ship work that matters.",
];

export const education = {
  school: 'Manipal University Jaipur',
  degree: 'B.Tech CSE',
  period: '2024–2028',
  cgpa: '9.00',
};

export const experience = { role: 'Software Development Intern', company: 'DRDO', period: 'July 2025' };

/** The timeline. Projects are added to it by date. `when` is a month and a year. */
export const milestones = [
  { when: 'October 2024', what: 'Started my B.Tech', note: 'Computer Science at Manipal University Jaipur' },
  { when: 'July 2025', what: 'Interned at DRDO', note: 'Built a medicine management system in Java and MySQL that replaced manual records' },
  { when: 'June 2028', what: 'Expected graduation', note: 'B.Tech in Computer Science and Engineering', ahead: true },
];

/** Shown in this order, numbered 01, 02, 03… */
export const projects: Project[] = [
  {
    slug: 'codeatlas',
    name: 'CodeAtlas',
    tagline: 'AI code intelligence that predicts what a code change will break',
    short: 'An AI tool for understanding code',
    plain: 'Ask questions about any codebase in plain English, and see what a code change might break.',
    highlights: [
      { value: '477', label: 'real bug-causing commits tested, from 5 open-source projects' },
      { value: '70%', label: 'of 201 test cases: it picked the right test to run' },
      { value: '929', label: 'automated tests' },
    ],
    problem: 'You changed one function. Which of the other thousand just broke?',
    date: 'October 2026',
    built: [
      'Blast Radius: given a pull request, it ranks the files, functions and tests it could break, using call graphs and git co-change history, without executing code.',
      'A Python worker (tree-sitter, networkx) that parses repositories into call graphs.',
      'RAG question answering with hybrid keyword and vector search (pgvector) and a local LLM through llama.cpp.',
      'Shipped as a GitHub App, an MCP server for AI coding agents, and a live demo.',
    ],
    metrics: [
      { value: '477', label: 'real regressions from 5 open-source repos in the evaluation' },
      { value: '70%', label: "of 201 testable cases: the fix's test was selected" },
      { value: '6%', label: 'of the test suite run (median) to get there' },
      { value: '929', label: 'automated tests' },
    ],
    tech: ['Python', 'tree-sitter', 'TypeScript', 'Express', 'React', 'PostgreSQL', 'pgvector', 'Redis Streams', 'MCP'],
    links: {
      github: 'https://github.com/namanpardasani/codeatlas',
      demo: 'https://codeatlas-demo.onrender.com',
      demoNote: 'Free hosting: may take a moment to wake up',
    },
    shot: { alt: 'CodeAtlas drawing the import map of the psf/requests repository, with an import cycle marked in red' },
    diagram: {
      cols: 5, rows: 3,
      caption: 'Two signals meet in the ranking: who calls this code, and what has changed with it before.',
      nodes: [
        { id: 'repo', label: 'Git repository', sub: 'never executed', at: [0, 0] },
        { id: 'parse', label: 'tree-sitter', sub: 'parse every file', at: [1, 0] },
        { id: 'graph', label: 'Call graph', sub: 'who calls whom', at: [2, 0] },
        { id: 'blast', label: 'Blast Radius', sub: 'rank the impact', at: [3, 0], key: true },
        { id: 'app', label: 'GitHub App', sub: 'comments on the PR', at: [4, 0] },
        { id: 'cochange', label: 'Co-change', sub: 'what moves together', at: [2, 1] },
        { id: 'mcp', label: 'MCP server', sub: 'for AI coding agents', at: [4, 1] },
        { id: 'embed', label: 'Embeddings', sub: 'fastembed', at: [1, 2] },
        { id: 'vec', label: 'pgvector', sub: 'in PostgreSQL', at: [2, 2] },
        { id: 'search', label: 'Hybrid search', sub: 'keywords + vectors', at: [3, 2] },
        { id: 'llm', label: 'Local LLM', sub: 'answers with citations', at: [4, 2] },
      ],
      edges: [['repo', 'parse'], ['parse', 'graph'], ['graph', 'blast'], ['blast', 'app'], ['repo', 'cochange'], ['cochange', 'blast'], ['blast', 'mcp'], ['parse', 'embed'], ['embed', 'vec'], ['vec', 'search'], ['search', 'llm']],
    },
    study: {
      summary: 'CodeAtlas reads a repository without running it and builds a map: files, functions, calls and history. Blast Radius uses that map to answer the question every reviewer has, which is what else this change could break and which tests are worth running first.',
      decisions: [
        { title: 'Never run the code', body: 'Everything comes from static analysis and git history. That makes it safe to point at any public repository, and it is why the tool says “run the full suite” when it cannot be sure.' },
        { title: 'Read the call graph backwards', body: 'Impact flows from a function to its callers. Each hop multiplies the score by 0.6, for at most four hops, and only the strongest path counts, so every result can be explained by one chain of calls.' },
        { title: 'Use history as a second opinion', body: 'Files that keep changing together are linked even when no call connects them. The evaluation showed this carries most of the signal beyond the changed files.' },
        { title: 'Refuse before asking the model', body: 'If the retrieved code is a weak match for the question, the chat says so without calling the LLM. A confident answer from weak evidence is worse than none.' },
      ],
      testing: [
        '477 bug-introducing commits from requests, flask, axios, express and got, each replayed using only the history that existed before it.',
        'Test selection was measured on the 201 cases with an existing test for the fix. That test was included 70% of the time, while a median 6% of the suite was selected.',
        'Impact ranking on 23 hand-validated pairs scored an MRR of 0.831, against 0.670 for simply listing the changed files.',
        '929 automated tests across the worker, API and MCP server.',
      ],
      bugs: [
        { title: 'One change lit up everything', symptom: 'On a real commit, eleven files tied for first place, above the file that actually called the changed code.', cause: 'A changed function marked its whole file as changed, and through it every file importing that file.', fix: 'Track module-level code separately from functions, and follow imports by name.' },
        { title: 'Selecting 68% of the tests', symptom: 'A small change in requests selected 68% of the test suite, which helps nobody.', cause: 'Any test file that imported a changed symbol was included as a whole.', fix: 'Follow the call sites inside each test instead. The same change went from 68% to 1%.' },
      ],
      limits: [
        'The regression labels are noisy: a check by an AI reviewer judged about half of them correct after filtering.',
        'Across all 477 pairs the ranking gain was not statistically significant, and a simple same-folder rule did slightly better beyond the changed files.',
        'It analyses TypeScript, JavaScript and Python in public GitHub repositories only.',
        'The free hosted demo is read-only. Chat and semantic search need the local setup.',
      ],
    },
  },
  {
    slug: 'flagforge',
    name: 'FlagForge',
    tagline: 'Feature flag & experimentation platform',
    short: 'A feature flag platform',
    plain: 'Turn app features on or off for some users without redeploying.',
    highlights: [
      { value: '1,000', label: 'requests per second handled in a load test on one laptop' },
      { value: '25 ms', label: 'response time for 95% of requests at that load' },
      { value: '99.9%', label: 'less database work once I added caching (3,000 operations down to 3)' },
    ],
    problem: 'You want to ship to 10% of users, and be able to take it back in a second.',
    date: 'October 2026',
    built: [
      'A multi-tenant platform with JWT auth and role-based access.',
      'Hash-based percentage rollouts, targeting rules and A/B experiments.',
      'An SDK that evaluates flags locally and receives live updates over Server-Sent Events.',
      'A load test that exposed a slow path: every evaluation was reading PostgreSQL. Redis caching fixed it.',
    ],
    metrics: [
      { value: '1,000', label: 'requests per second held in a load test on one laptop' },
      { value: '25 ms', label: 'p95 latency at that load' },
      { value: '3', label: 'database operations per 1,000 polls with the cache on, down from 3,000' },
      { value: '10,000', label: 'hash buckets, so a rollout can move in steps of 0.01%' },
    ],
    tech: ['TypeScript', 'Node.js', 'Express', 'React', 'PostgreSQL', 'Prisma', 'Redis', 'SSE'],
    links: {
      github: 'https://github.com/namanpardasani/flagforge',
      demo: 'https://flagforge-khaki.vercel.app/',
    },
    shot: { alt: 'FlagForge front page: a grid of dots, each one a user, with 20 percent of them lit by a rollout' },
    diagram: {
      cols: 5, rows: 2,
      caption: 'The stream is a doorbell. It says a new version exists, and the SDK fetches it, so a lost event cannot corrupt anything.',
      nodes: [
        { id: 'dash', label: 'Dashboard', sub: 'React', at: [0, 0] },
        { id: 'api', label: 'API', sub: 'JWT, roles, tenants', at: [1, 0] },
        { id: 'pg', label: 'PostgreSQL', sub: 'source of truth', at: [2, 0] },
        { id: 'redis', label: 'Redis', sub: 'cache, optional', at: [1, 1] },
        { id: 'sse', label: 'SSE stream', sub: '"now at version 42"', at: [2, 1] },
        { id: 'sdk', label: 'SDK', sub: 'evaluates locally', at: [3, 1], key: true },
        { id: 'app', label: 'Your app', sub: 'just a function call', at: [4, 1] },
      ],
      edges: [['dash', 'api'], ['api', 'pg'], ['api', 'redis'], ['api', 'sse'], ['sse', 'sdk'], ['sdk', 'app']],
    },
    study: {
      summary: 'FlagForge puts a release behind a switch. Turn it on for a few people, watch, widen it, or take it back. Checking a flag has to be so cheap and so reliable that nobody thinks about it, which pushed most of the design into the SDK.',
      decisions: [
        { title: 'Hash the user, do not store them', body: 'A user falls into one of 10,000 buckets by hashing the flag and user together. Raising a rollout from 20% to 30% only adds people, and nobody flips back and forth.' },
        { title: 'Evaluate inside the app', body: 'The SDK downloads the rules once and decides locally. A flag check is a function call, and it keeps working if FlagForge is down.' },
        { title: 'Server-Sent Events, not WebSockets', body: 'Updates only travel one way. SSE is an ordinary HTTP response that stays open, so it needs no extra protocol. The event carries a version number, not the data.' },
        { title: 'Redis is allowed to disappear', body: 'PostgreSQL holds the truth. If Redis goes away, the app gets slower but keeps working, and login rate limits fall back to memory instead of switching off.' },
      ],
      testing: [
        'A fixed-rate load test at 1,000 requests per second on one laptop, with latency counted from when each request was due, so queueing is included.',
        'Tenant isolation tests that try to reach one workspace from another.',
        'The real server run through a frozen Redis, dropped streams and shutdown with streams still open.',
        'Median time from an API call to the SDK seeing the change: 24 to 26 ms on localhost.',
      ],
      bugs: [
        { title: 'Evaluation read the database every time', symptom: 'Asked for 1,000 requests per second, the server managed about 880, with a p95 of 2.1 seconds.', cause: 'The poll endpoint used the cache, but server-side evaluation went to PostgreSQL on every call.', fix: 'Evaluate against the same cached configuration. It now holds 1,000 per second with a p95 of 25 ms.' },
        { title: 'Shutdown could hang forever', symptom: 'With Redis unreachable, the server never finished stopping.', cause: 'The polite QUIT command waited behind queued commands that could never be sent.', fix: 'Give it one second, then disconnect by force.' },
      ],
      limits: [
        'Load numbers come from one laptop running both the server and the load generator.',
        'The dashboard flag list tops out near 340 requests per second. I left it uncached so it always shows what the database says.',
        'The SDK is server-side only. A browser SDK would expose the targeting rules.',
      ],
    },
  },
  {
    slug: 'zerodrift',
    name: 'Zerodrift',
    tagline: 'Payments backend that stays correct under failure',
    short: 'A payments backend',
    plain: 'A payments system that never charges twice or loses money, even when things crash.',
    highlights: [
      { value: '60,000', label: 'test operations while things were breaking, with no double charges' },
      { value: '167', label: 'failures caused on purpose, with every paisa accounted for' },
      { value: '361', label: 'automated tests' },
    ],
    problem: 'The network drops, the customer taps Pay again. Who gets charged twice?',
    date: 'November 2026',
    built: [
      'A double-entry ledger with idempotent payment APIs.',
      'Saga orchestration with the transactional outbox pattern, HMAC-signed webhooks and reconciliation.',
      'Kubernetes (kind) and Helm deployment with Prometheus, Grafana, OpenTelemetry and Jaeger.',
      'A chaos harness with Toxiproxy and 200 virtual users. It found 2 real bugs, both fixed.',
    ],
    metrics: [
      { value: '60,000', label: 'operations across 6 chaos runs, no double charges' },
      { value: '167', label: 'faults injected, money conserved to the paisa' },
      { value: '54 / 54', label: 'invariant checks passed' },
      { value: '361', label: 'automated tests' },
    ],
    tech: ['NestJS', 'TypeScript', 'Kysely', 'PostgreSQL', 'Redis', 'Kafka', 'Kubernetes', 'Helm', 'OpenTelemetry'],
    links: { github: 'https://github.com/namanpardasani/zerodrift' },
    shot: { alt: 'Zerodrift front page: a ledger machine with its drift needle on zero, printing a receipt' },
    diagram: {
      cols: 6, rows: 3,
      caption: 'Every arrow can be repeated safely. A timeout is treated as an unknown outcome, never as a failure.',
      nodes: [
        { id: 'client', label: 'Checkout', sub: 'may retry at any time', at: [0, 0] },
        { id: 'api', label: 'Payments API', sub: 'idempotency key', at: [1, 0], key: true },
        { id: 'outbox', label: 'Outbox', sub: 'same DB transaction', at: [2, 0] },
        { id: 'kafka', label: 'Kafka', sub: 'at least once', at: [3, 0] },
        { id: 'hook', label: 'Webhooks', sub: 'HMAC signed, retried', at: [4, 0] },
        { id: 'merchant', label: 'Merchant', sub: 'verifies signature', at: [5, 0] },
        { id: 'bank', label: 'Mock bank', sub: 'allowed to lie', at: [0, 1] },
        { id: 'saga', label: 'Saga', sub: 'hold, charge, capture', at: [1, 1] },
        { id: 'ledger', label: 'Ledger', sub: 'debits = credits', at: [2, 1], key: true },
        { id: 'recon', label: 'Reconciliation', sub: 'books against bank', at: [2, 2] },
      ],
      edges: [['client', 'api'], ['api', 'outbox'], ['outbox', 'kafka'], ['kafka', 'hook'], ['hook', 'merchant'], ['api', 'saga'], ['saga', 'bank'], ['saga', 'ledger'], ['ledger', 'outbox'], ['ledger', 'recon'], ['bank', 'recon']],
    },
    study: {
      summary: 'Zerodrift is a payments and wallet backend with four services, a double-entry ledger and a mock bank that misbehaves on purpose. The interesting part is the proof: a harness that kills pods, pauses Kafka and repeats requests, then asks the databases whether a single paisa went missing.',
      decisions: [
        { title: 'The database enforces the money rules too', body: 'Amounts are integers. Journal entries cannot be edited or deleted. A deferred constraint makes PostgreSQL itself refuse to commit a transaction whose debits and credits differ, whichever code path wrote it.' },
        { title: 'A timeout is not a failure', body: 'If the bank does not answer, the money may or may not have moved. The payment stays in processing with the funds held, and a recovery job asks the bank again with the same reference.' },
        { title: 'Duplicates wait at a unique index', body: 'The idempotency key is claimed inside the payment transaction. A simultaneous duplicate blocks until the first one finishes, then receives the same stored response.' },
        { title: 'Events are written with the change', body: 'The outbox row commits in the same transaction as the payment, so an event cannot be lost or invented. Consumers remember what they have handled.' },
      ],
      testing: [
        'Six chaos runs of 10,000 operations each with 200 virtual users on a local Kubernetes cluster, with 167 faults: 101 pod kills plus Kafka pauses, bank faults and network partitions.',
        'Nine invariants checked after every run, from “the sum of all balances is zero” to “one capture per payment”. All 54 checks passed.',
        '6,041 duplicate requests sent on purpose, with no double charge.',
        '361 automated tests, using real PostgreSQL, Kafka and Redis in containers.',
      ],
      bugs: [
        { title: 'The ledger deadlocked its own connection pool', symptom: 'In the first chaos run both ledger pods stopped answering, with 27 sessions idle in a transaction.', cause: 'Capturing a hold asked the pool for a second connection while still holding the first. Under load, everyone held one and waited for another.', fix: 'Use the open transaction for that query, and time out when waiting for a connection. The new test runs 30 captures through a pool of 3.' },
        { title: 'Kafka forgot everything on restart', symptom: '439 successful payments had no webhook event, yet consumer lag was zero.', cause: 'The image kept its data in a temporary folder. The persistent volume was mounted, but unused.', fix: 'Point Kafka at the volume. After that, nine Kafka pauses across six runs lost nothing.' },
      ],
      limits: [
        'The bank is a mock, and nothing here moves real money.',
        'The chaos runs used one Kubernetes node, one PostgreSQL instance and one Kafka broker, so losing a whole machine is not covered.',
        'Throughput was about 46 operations per second on a busy laptop. That number describes the laptop, not the design.',
        'One run took 759 seconds to settle because webhook consumption stalled. It has not happened again, and I still do not know why.',
      ],
    },
  },
  {
    slug: 'nebuladb',
    name: 'NebulaDB',
    tagline: 'Crash-safe, Redis-compatible database built from scratch in Go',
    short: 'A database written from scratch in Go',
    plain: 'My own database, built from scratch, that survives crashes without losing data.',
    highlights: [
      { value: '3,000', label: 'forced crashes, with no confirmed write lost' },
      { value: '~10x', label: 'faster saves after I batched them together' },
      { value: '4.58M', label: 'operations checked across those crashes' },
    ],
    problem: 'A database says “saved”, then the process dies. Is your write still there?',
    date: 'December 2026',
    built: [
      'An LSM-tree storage engine using the Go standard library: write-ahead log with group commit, skip-list memtable, SSTables, Bloom filters, compaction and MANIFEST-based crash recovery. It speaks the Redis protocol (RESP).',
      'Leader/follower replication and a Raft consensus cluster, tested with a deterministic simulator across 1,000 seeds.',
      '12 fuzz targets and 500 bit-flip corruption tests. Testing found 7 real bugs, all fixed with regression tests.',
      'Benchmarks against Redis, Pebble and BadgerDB, including where it loses.',
    ],
    metrics: [
      { value: '3,000', label: 'random kill -9 crashes, 0 acknowledged writes lost' },
      { value: '0 of 1,341', label: 'acknowledged writes lost across 4 Raft leader kills' },
      { value: '~10x', label: 'durable write throughput from group commit (405 to 3,948 ops/s)' },
      { value: '4.58M', label: 'acknowledged operations checked during those crashes' },
    ],
    tech: ['Go', 'LSM-tree', 'WAL', 'Raft', 'RESP', 'Fuzzing'],
    links: { github: 'https://github.com/namanpardasani/nebulaDB' },
    shot: { alt: 'NebulaDB Inspector showing incoming writes, the layers of the LSM tree and engine activity' },
    diagram: {
      cols: 6, rows: 2,
      caption: 'A write is acknowledged only after the log is on disk. Everything after that can be rebuilt.',
      nodes: [
        { id: 'client', label: 'redis-cli', sub: 'any Redis client', at: [0, 0] },
        { id: 'resp', label: 'RESP server', sub: 'parse, pipeline', at: [1, 0] },
        { id: 'wal', label: 'WAL', sub: 'group commit + fsync', at: [2, 0], key: true },
        { id: 'mem', label: 'Memtable', sub: 'skip list', at: [3, 0] },
        { id: 'l0', label: 'L0 SSTables', sub: 'newest first', at: [4, 0] },
        { id: 'l1', label: 'L1 and below', sub: 'after compaction', at: [5, 0] },
        { id: 'f1', label: 'Raft follower', at: [0, 1] },
        { id: 'raft', label: 'Raft leader', sub: 'commit by majority', at: [1, 1], key: true },
        { id: 'f2', label: 'Raft follower', at: [2, 1] },
        { id: 'bloom', label: 'Bloom filters', sub: 'skip absent keys', at: [4, 1] },
        { id: 'man', label: 'MANIFEST', sub: 'atomic file set', at: [5, 1] },
      ],
      edges: [['client', 'resp'], ['resp', 'wal'], ['wal', 'mem'], ['mem', 'l0'], ['l0', 'l1'], ['resp', 'raft'], ['raft', 'f1'], ['raft', 'f2'], ['bloom', 'l0'], ['l1', 'man']],
    },
    study: {
      summary: 'NebulaDB is a key-value database you can point redis-cli at. Every layer under the socket is written from scratch: protocol parser, write-ahead log, memtable, table format, Bloom filters, block cache, compaction, recovery, replication and Raft. I built it to understand what a database is really promising when it says OK.',
      decisions: [
        { title: 'One fsync for many writers', body: 'An fsync costs about 2.4 ms on my machine, so one per write caps throughput. The first writer to arrive leads: it drains the queue, writes the whole group and syncs once. Durable writes went from 405 to 3,948 per second.' },
        { title: 'Refuse to start rather than guess', body: 'A bad record at the very end of the log is a torn write and is cut off. A bad record with valid data after it means real damage, so the database refuses to open instead of silently dropping data.' },
        { title: 'After a failed fsync, stop writing', body: 'Retrying an fsync can report success without the data being on disk. The log refuses further writes until a restart.' },
        { title: 'Files change as a set', body: 'Flushes and compactions record which files are live in a MANIFEST. A crash halfway leaves either the old set or the new one, never a mix.' },
      ],
      testing: [
        '3,000 kill and restart cycles of the real server binary with 8 concurrent writers. After each restart, every key is checked against a model of what was acknowledged.',
        'A fault-injecting filesystem that tears writes, fails fsync, fills the disk and flips bits. Of 500 random bit flips, 181 were refused at open, 319 were caught on read, and none produced a wrong answer.',
        'A deterministic Raft simulator with partitions, loss, delay and crashes, passing 1,000 seeds, plus three real processes with the leader killed.',
        '12 fuzz targets across the protocol, log, table, manifest and filter formats.',
      ],
      bugs: [
        { title: 'An acknowledged write vanished after a flush', symptom: 'After a simulated power loss, one key came back with an older value.', cause: 'The memtable could be swapped in the middle of a commit group. Later writes in that group sat in a log segment that was then deleted.', fix: 'Swap only between groups, and refuse to seal a memtable unless its last sequence number matches the log. A test puts the bug back and catches 339 violations.' },
        { title: 'A Raft leader stuck sending the same batch', symptom: 'After a healed partition, one follower stayed a single entry behind for 3,000 ticks while messages piled up.', cause: 'After a rejection the leader stepped back too far, and a successful reply that changed nothing never moved it forward again.', fix: 'Every success now repairs the next index. Only the simulator found this, on seed 19, because it needs reordered messages.' },
        { title: 'A failed sync deleted a file still in use', symptom: 'The database refused to start: a live table was missing.', cause: 'A failed MANIFEST fsync was treated as “did not happen”, so the new table was deleted. The record had in fact been written.', fix: 'A failure with an unknown outcome is now its own case: keep the files and let the next startup decide.' },
      ],
      limits: [
        'It covers strings, expiry, scans and counters, not all of Redis: no lists, hashes, sets or transactions.',
        'Redis is faster on most write workloads: 4,797 against 3,948 durable writes per second, and 48,010 against 5,586 for 16 KB values.',
        'Raft mode has fixed membership and no log compaction yet, and I have not benchmarked it.',
        'Power loss is simulated by the test filesystem, not by pulling a real plug.',
      ],
    },
  },
];

/** Group name, then what is in it. */
export const skills: Record<string, string[]> = {
  Languages: ['TypeScript', 'JavaScript', 'Python', 'Java', 'Go', 'C', 'SQL'],
  Frontend: ['React', 'Next.js', 'Tailwind CSS'],
  Backend: ['Node.js', 'Express', 'NestJS', 'FastAPI', 'REST APIs', 'JWT/OAuth', 'Kafka', 'Microservices', 'Event-driven architecture', 'Raft'],
  Databases: ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Prisma', 'pgvector'],
  AI: ['RAG', 'Vector search', 'MCP'],
  'DevOps & Testing': ['Docker', 'Kubernetes', 'Helm', 'GitHub Actions', 'Prometheus', 'Grafana', 'Playwright', 'k6', 'Git', 'Linux'],
};

export const achievements = [
  { title: "Dean's List", note: 'Two consecutive semesters' },
  { title: 'NPTEL Elite certificates', note: 'Data Structures and Algorithms, Design and Analysis of Algorithms' },
  { title: 'Red Hat RH124 & RH134', note: 'System Administration I and II' },
  { title: '100+ problems on LeetCode', note: 'And more coming' },
  { title: 'Junior Coordinator', note: 'IEEE Student Branch MUJ' },
  { title: 'Randomize MUJ & Marksoc MUJ', note: 'Junior Working Team Member' },
];
