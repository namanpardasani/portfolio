# Homepage audit

26 December 2026. Hallmark v2.0.0 (`audit`, genre: atmospheric, inferred), rendered at 320 to 1920px, plus one Lighthouse mobile run on the production build. Raw linter output: `.hallmark/before.txt`.

**Verdict:** polish, not a redesign. Keep the NP hero, the full-width project names, the four demos, the measured numbers and the email close.

## Top 5, in fix order

These can all be fixed without changing the text, the content or the overall design.

| # | Issue | Where | Gate |
|---|---|---|---|
| 1 | Sideways scroll on 320px phones: the page is 369px wide because "0 of 1,341" cannot shrink. `html` also lacks `overflow-x: clip`. | `src/components/Metrics.astro`, `src/styles/global.css` | 34, Floor |
| 2 | The email address breaks over two lines at 320px. | `src/components/Contact.astro` | 49a, Floor |
| 3 | At 1920px the hero glow ends in a hard vertical line, and the amber full stop touches the picture frame. | `src/components/Hero.astro` | seen in screenshots |
| 4 | Lighthouse performance is 93 against a target of 95. Total blocking time is 310 ms, mostly the scroll script and the hero drawing. | `src/scripts/main.ts`, `src/scripts/portrait.ts` | Lighthouse |
| 5 | 47 colours are written directly instead of using shared names. | `src/styles/global.css` and components | 48, Floor |

Other Lighthouse scores: accessibility 100, best practices 100, SEO 100. Largest contentful paint 1.1 s, layout shift 0.

## Needs the owner's decision

These change the text or the design, so they are not in the top 5.

- **Same layout four times** (9, 8). Every project runs number, name, story, drawing, figures, demo, buttons. Opening Zerodrift and CodeAtlas with their demos would break the rhythm.
- **The strongest idea is hidden** (signature). "Kill this website" appears only after scrolling. The hero's `kill -9` could crash the whole page.
- **Hero text** (58, 66). Four pieces of text sit before the buttons. The city and clock add little.
- **Too many words on one screen** (58). 128 words around the CodeAtlas figures and demo, against a guide of about 80.
- **Five font weights** (F19): 400, 500, 600, 700 and 800, where three would do.

## Minor

- The hero name has no `overflow-wrap` (50).
- `h2` and `h3` have more space below than above in the project headers (71).
- The ₹500 price does not use tabular figures (F6).
- The terminal window has both a border and a wide shadow (F24).

## Reviewed and dismissed

- 82, "100 identical marks": they are the users in the rollout demo.
- 39b, "controls too tall": they are the Raft nodes.
- 2b, "gradient text": it is the scroll fill on the project names.
- 64, "monospace labels": they belong to the terminal style.
- 24b, off-scale spacing (48 places): spacing scales with the screen on purpose.
- 29, glow: it marks the Raft leader, which is a state.
