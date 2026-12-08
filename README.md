# New World Fool Productions — website

Source for [newworldfoolproductions.com](https://newworldfoolproductions.com), built with [Astro](https://astro.build).

Hosted on **Netlify** (Cloudflare sits in front as DNS/proxy). Netlify builds with `npm run build` and publishes `dist/`; anything in `netlify/functions/` is deployed as a serverless function automatically.

## Commands

| Command           | Action                                                   |
| :---------------- | :------------------------------------------------------- |
| `npm install`     | Install dependencies                                     |
| `npm run dev`     | Local dev server at `localhost:4321` (no functions)      |
| `npm run build`   | Build the site into `dist/`                              |
| `npm run preview` | Preview the built site                                   |
| `npx netlify dev` | Local dev **with** functions + Blobs (needed for the ARG) |

## Layout

```text
src/
  data/films.ts        Film list — titles, posters, stills, laurels, credits
  data/arg.ts          ARG tape config (URLs, labels, videos)
  pages/               One file per route
  pages/films/[slug]   Film detail pages, generated from data/films.ts
  pages/footage/[slug] ARG password pages, generated from data/arg.ts
  layouts/Layout.astro Shared <head> (SEO + link previews), nav, footer
netlify/functions/
  footage.mts          ARG password check + global solve state
public/                Static files served as-is (images, logo, favicon)
public/og/             1200×630 link-preview images
```

## Contact form

Submits through [FormSubmit](https://formsubmit.co) to newworldfoolproductions@gmail.com. Spam is filtered with a hidden honeypot field.

## ARG ("Recovered Footage")

Three password pages at `/footage/<slug>` (slugs in `src/data/arg.ts`). Each takes a 10-character code:

- The code is checked **server-side** by `netlify/functions/footage.mts`, so it never reaches the browser until solved. Passwords live in Netlify environment variables — **never commit them** (this repo is public):
  - `ARG_PASSWORD_TAPE_1`, `ARG_PASSWORD_TAPE_2`, `ARG_PASSWORD_TAPE_3`
  - Set in Netlify → Site configuration → Environment variables (mark as secret). Locally, put them in `.env` (gitignored).
- The first correct guess is stored in Netlify Blobs (store `arg-solves`). From then on **every** visitor sees the password in green and the same 24-hour countdown.
- The browser that solves it first emails newworldfoolproductions@gmail.com via FormSubmit.
- **Videos are Netlify environment variables, not code** (the repo is public): `ARG_FILM_URL_TAPE_<n>` is the film a tape plays once solved (sent to the browser only after the solve), and `ARG_ARCHIVE_VIDEO_TAPE_<n>` is the "Exhibit A" video at the bottom of tape n (read at build time).
- **Tapes for phases not yet reached return 404**, page and password check alike (`netlify/edge-functions/arg-home.ts` and `netlify/functions/footage.mts`), so tape 2 and 3 can't be found or solved early.
- To reset a tape (e.g. after testing), delete its key from the `arg-solves` store in Netlify → Blobs, or run `npx netlify blobs:delete arg-solves <slug>`. Locally: `npm run arg:reset-local`.

### Recovered files

The bottom of every tape page lists the ARG's files. Which files exist, their display names, and which phase unlocks each one are set in `argFiles` in `src/data/arg.ts`.

- **Contents are never committed** (this repo is public). Put the real files in the git-ignored `arg-files/` folder, named to match each entry's `file`, then run `npm run arg:upload` to push them to Netlify Blobs (store `arg-files`). Re-run after any edit; no redeploy needed. One-time setup: `npx netlify login`, then `npx netlify link`.
- `netlify/functions/files.mts` serves them at `/api/files/<file>`, only once `ARG_PHASE` has reached the file's `phase`. Until then the page shows a redacted placeholder, and the server never sends the locked file's name or contents. Solving a password does **not** unlock files.
- Text (`.txt`, `.md`) opens in an on-page viewer that renders it as an internal (eyes-only) Agency document. An optional header at the top of the file sets the classification marking, agency, document number, memo fields, a red stamp (e.g. EYES ONLY), and an internal handling line; `████` or `[REDACTED]` become black bars; lines starting with `> ` become handwritten margin notes. See `arg-files/_TEMPLATE.txt` (local only). Images open on an evidence card with previous/next. Audio (`.wav`, `.mp3`, `.m4a`) plays inline; keep puzzle audio as WAV so compression doesn't damage it. Images and audio have download buttons (`/api/files/<file>?download` sends the whole file under its display name). Anything else (`.pdf`) opens in a new tab.
- Locally (`npm run dev:netlify`), files not yet uploaded are read straight from `arg-files/`.

### Phases (homepage takeover + file unlocks)

You move the ARG forward by hand with one Netlify environment variable, **`ARG_PHASE`**:

| `ARG_PHASE` | newworldfoolproductions.com/ goes to | Files unlocked |
|---|---|---|
| *(empty)* | the normal homepage | phase 1 files (tape pages are still reachable directly) |
| `1` | tape 1 | phase 1 |
| `2` | tape 2 | phases 1–2 |
| `3` | tape 3 | phases 1–3 |

Change it in Netlify → Environment variables, then **Deploys → Trigger deploy** (variables only apply after a deploy). Solving a tape's password only starts that tape's 24-hour countdown (and plays the film on tape 3).

- Redirect handled by `netlify/edge-functions/arg-home.ts`. Only `/` is affected; every other page works normally.
- Each tape's **Go to homepage** button links to `/?home`, which sets a cookie so that visitor can browse the normal site for the rest of their browser session.
- Locally: set `ARG_PHASE` in `.env` and restart `npm run dev:netlify`.
