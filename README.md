# namanpardasani.vercel.app

My portfolio: who I am, what I have built, and how to reach me. A fast static site.

Each project page has a small working model of its main idea:

| Demo | Code |
|---|---|
| Raft: elections, replication, commit by majority | [`raft-core.ts`](src/scripts/demos/raft-core.ts) |
| Idempotent payments | [`pay.ts`](src/scripts/demos/pay.ts) |
| Blast radius over a call graph | [`blast-core.ts`](src/scripts/demos/blast-core.ts) |
| Hash-based rollouts (MurmurHash3) | [`rollout-core.ts`](src/scripts/demos/rollout-core.ts) |

## Run it

```sh
npm install
npm run dev      # http://localhost:4321
npm test         # 300 seeded Raft runs with random kills, hashing
npm run build    # type-check and build into dist/
```

Built with Astro and TypeScript, with no UI framework and no animation library. To change the content, see [UPDATE_GUIDE.md](UPDATE_GUIDE.md).
