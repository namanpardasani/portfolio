# namanpardasani.vercel.app

My portfolio. It is a static site that keeps its own write-ahead log.

Interactions are appended to a checksummed log in your browser. Press **Kill this website** and the page writes half a record, falls apart and reloads for real. On the way back up it verifies every checksum, throws away the torn record and replays the rest. The code is in [`src/scripts/wal.ts`](src/scripts/wal.ts), and a test cuts the log at every possible position to check recovery.

The project demos are small working models:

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
npm test         # log recovery, 300 seeded Raft runs with random kills, hashing
npm run build    # type-check and build into dist/
```

Built with Astro and TypeScript, with no UI framework and no animation library. To change the content, see [UPDATE_GUIDE.md](UPDATE_GUIDE.md).
