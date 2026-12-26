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

export interface Project {
  slug: string;
  name: string;
  tagline: string;
  /** One line: what goes wrong without this project. */
  problem: string;
  date: string;
  built: string[];
  metrics: Metric[];
  tech: string[];
  links: { github: string; demo?: string; demoNote?: string };
}

export const site = {
  url: 'https://namanpardasani.vercel.app',
  title: 'Naman Pardasani — Software Engineer | Backend & Distributed Systems',
  description:
    'Naman Pardasani is a Computer Science student at Manipal University Jaipur (MUJ) building backend and distributed systems: databases, payments, developer tools and AI. Open to SDE internships.',
};

export const profile = {
  firstName: 'Naman',
  lastName: 'Pardasani',
  greeting: "Hey, I'm",
  tagline: "I build systems that don't lose data.",
  role: 'Backend and distributed systems. Third-year Computer Science student at Manipal University Jaipur, learning by building.',
  availability: 'Open to SDE internships',
  location: 'Jaipur, IN',
  timeZone: 'Asia/Kolkata',
  timeZoneLabel: 'IST',
  email: 'pardasaninaman@gmail.com',
  resume: '/resume.pdf',
};

export const links = {
  github: 'https://github.com/namanpardasani',
  linkedin: 'https://www.linkedin.com/in/naman-pardasani-43b21634a/',
  leetcode: 'https://leetcode.com/u/Naman_Pardasani/',
};

export const nav = [
  { label: 'Projects', href: '/#projects' },
  { label: 'GitHub', href: links.github },
  { label: 'LinkedIn', href: links.linkedin },
];

export const education = {
  school: 'Manipal University Jaipur',
  degree: 'B.Tech in Computer Science and Engineering',
  period: 'Oct 2024 – Jun 2028',
  cgpa: '9.00',
};

export const experience = [
  {
    role: 'Software Development Intern',
    company: 'DRDO (DRDE Gwalior)',
    period: 'July 2025',
    points: [
      'Built a Medicine Management System in Java Swing and MySQL that automated patient registration, inventory, billing and pharmacy workflows.',
      'Added automatic stock updates and printable sales and stock reports with JDBC, replacing manual record keeping.',
    ],
  },
];

/** Shown in this order, numbered 01, 02, 03… */
export const projects: Project[] = [
  {
    slug: 'nebuladb',
    name: 'NebulaDB',
    tagline: 'Crash-safe, Redis-compatible database built from scratch in Go',
    problem: 'A database says "saved", then the process dies. Is your write still there?',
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
      { value: '7', label: 'real bugs found by testing, then fixed' },
    ],
    tech: ['Go', 'LSM-tree', 'WAL', 'Raft', 'RESP', 'Fuzzing'],
    links: { github: 'https://github.com/namanpardasani/nebulaDB' },
  },
  {
    slug: 'zerodrift',
    name: 'Zerodrift',
    tagline: 'Payments backend that stays correct under failure',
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
  },
  {
    slug: 'codeatlas',
    name: 'CodeAtlas',
    tagline: 'AI code intelligence that predicts what a code change will break',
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
  },
  {
    slug: 'flagforge',
    name: 'FlagForge',
    tagline: 'Feature flag & experimentation platform',
    problem: 'You want to ship to 10% of users, and be able to take it back in a second.',
    date: 'October 2026',
    built: [
      'A multi-tenant platform with JWT auth and role-based access.',
      'Hash-based percentage rollouts, targeting rules and A/B experiments.',
      'An SDK that evaluates flags locally and receives live updates over Server-Sent Events.',
      'A k6 load test that exposed a slow path, fixed with Redis caching.',
    ],
    metrics: [
      { value: '1,000', label: 'requests per second sustained in a k6 load test' },
      { value: '25 ms', label: 'p95 latency at that load' },
    ],
    tech: ['TypeScript', 'Node.js', 'Express', 'React', 'PostgreSQL', 'Prisma', 'Redis', 'SSE'],
    links: {
      github: 'https://github.com/namanpardasani/flagforge',
      demo: 'https://flagforge-khaki.vercel.app/',
    },
  },
];

export const skills: Record<string, string[]> = {
  languages: ['TypeScript', 'JavaScript', 'Go', 'Python', 'Java', 'C', 'SQL'],
  backend: ['Node.js', 'Express', 'NestJS', 'FastAPI', 'REST APIs', 'JWT/OAuth'],
  data: ['PostgreSQL', 'Redis', 'MySQL', 'MongoDB', 'pgvector', 'Prisma'],
  systems_and_ai: ['Kafka', 'Raft', 'Microservices', 'Event-driven architecture', 'RAG', 'Vector search', 'MCP'],
  devops_and_testing: ['Docker', 'Kubernetes', 'Helm', 'GitHub Actions', 'Prometheus', 'Grafana', 'Playwright', 'k6', 'Git', 'Linux'],
  frontend: ['React', 'Next.js', 'Tailwind CSS'],
};

export const achievements = [
  "Dean's List, two consecutive semesters",
  'NPTEL Elite: Data Structures and Algorithms',
  'NPTEL Elite: Design and Analysis of Algorithms',
  'Red Hat System Administration I & II (RH124, RH134)',
  'Junior Coordinator, IEEE Student Branch MUJ',
  'Junior Working Team Member, Randomize MUJ and Marksoc MUJ',
];
