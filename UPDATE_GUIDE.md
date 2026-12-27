# How to update this site

Every push to `main` makes Vercel rebuild and publish the site in about a minute. There is nothing else to deploy.

## Change text, links, numbers, skills
Edit **`src/data/site.ts`**. Everything on the site comes from that file.

About me is `about`, the achievement cards are `achievements`, and the timeline is `milestones` plus your projects.

## Replace the resume
Overwrite **`public/resume.pdf`** and keep the file name.

## Add a project
In `src/data/site.ts`, copy a whole project block inside `projects`, then change it. The order in the list is the order on the page. The new project gets its card, page, drawing, timeline entry, sitemap entry and terminal command automatically.

- `plain` is the one-line description on the home page. Write it so a non-technical recruiter understands it.
- `highlights` are the three numbers on the home page. `metrics` are the ones on the project's own page.
- `short` is the note in the timeline.
- `slug` is the address: `/projects/your-slug`. Use lowercase letters, numbers and dashes.
- `diagram` is a grid. `at: [column, row]` starts from 0, and `edges` connects boxes by `id`.
- A project without an interactive demo simply does not show one.

## See changes before publishing
```sh
npm install      # first time only
npm run dev      # open http://localhost:4321
npm run build    # catches mistakes such as a missing field
```

## Publish
```sh
git add -A
git commit -m "Update resume"
git push
```
You can also edit files directly on github.com. Saving there publishes too.

## Less common
- **Google Search Console:** paste the verification code into `googleVerification` in `src/data/site.ts`.
- **New address:** change it in `src/data/site.ts`, `astro.config.mjs` and `public/robots.txt`.
- **Hero portrait:** it is made from `references/photo.png` by `npm run portrait`. For a new photo, also change the crop, outline and eye position at the top of `scripts/build-portrait.mjs`, and the visor outline (`VISOR`, `LENS`) in `src/scripts/portrait.ts`. The `references/` folder is never uploaded; only the character grid in `src/data/portrait.json` is.
- **Link preview image:** with `npm run dev` running, run `npm run og` in a second terminal.
