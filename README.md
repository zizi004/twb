# TWB Sound

Find the sound. Hear the message. Grow in faith.

TWB Sound is a mobile-first Progressive Web App for discovering Christian music, hymns, sermons, and Bible teachings.

## What works today

- Home, Discover, Search, Charts, and Library.
- Search by title, artist, church, topic, Scripture reference, or lyrics.
- A player that keeps playing while you change pages. It supports play, pause, seek, next, previous, speed, shuffle, and repeat.
- Save, follow, playlists, and listening position.
- Charts with a week and month toggle.
- Installable PWA shell: manifest, service worker, and an offline page.
- The app runs with no Supabase project and no API keys.

## Catalogue

Artists, churches, lyrics, and audio live in the repository until the database is connected. Scripture fields are citations. Chart rankings live in `src/data/charts.ts`. Saves and playlists stay in the browser until accounts are connected.

## What comes next

1. Supabase schema, row-level security, and real sign-in.
2. Sermon transcripts, chapters, and human review.
3. Meaning and mood discovery, labelled honestly when it is catalogue matching and when it is a configured model.
4. Humming recognition behind a replaceable provider.
5. Creator upload, moderation, and an earnings view.
6. Explicit audio downloads for offline listening.

## Stack

- React 19, TypeScript (strict), Vite
- Tailwind CSS
- React Router
- TanStack Query
- React Hook Form and Zod
- Lucide icons
- Vite PWA
- Vitest and Testing Library
- Oxlint

The planned production services are Netlify for hosting and Supabase for Postgres, Auth, and Storage. Neither account is connected yet.

## Prerequisites

- Node.js 22.12 or newer
- npm

## Install and run

From this folder:

```bash
npm install
npm run dev
```

Open the local URL Vite prints, usually `http://localhost:5173`.

Other commands:

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
npm run generate:samples
```

`npm run preview` serves the production build. Use that to check install and offline behaviour. The dev server does not register the service worker.

## Environment variables

Copy the example file only when you have values to add:

```bash
copy .env.example .env
```

| Name | Where it is used | Safe in the browser |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Future Supabase client | Yes |
| `VITE_SUPABASE_ANON_KEY` | Future Supabase client | Yes, this is the public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Future server functions only | No |
| Provider API keys | Future server functions only | No |

Leave the public values blank until a Supabase project exists. Do not put private keys in any `VITE_` variable. Do not commit `.env`.

On Netlify, set environment variables in the site dashboard. `netlify.toml` does not contain secrets.

## Database

There is no database yet. The app reads `src/data/catalogue.ts`. When Supabase is added, SQL migrations will live in `supabase/migrations` and this catalogue will become seed data.

## Audio files

Regenerate the melodies and icons with:

```bash
npm run generate:samples
```

Run that from the project root. It writes `public/audio/*.wav` and `public/icons/*.png`.

## Tests

`npm test` covers search, lyric matching, recommendations, playlist rules, audio files, and the main listener screens. External services are not called.

## Git and Netlify

Recommended branches:

- `main` for the stable app
- `feature/...` for a feature
- `fix/...` for a bug fix

Do not commit `.env`, `node_modules`, or `dist`.

The Netlify build command is `npm run build`. The publish directory is `dist`. Client routes redirect to `index.html`. A GitHub Actions workflow in `.github/workflows/ci.yml` runs typecheck, lint, test, and build. It has not run on GitHub yet, because this folder is not connected to a remote.

To deploy later:

1. Create a GitHub repository and push this project.
2. Create a Netlify site from that repository.
3. Confirm the build command and publish directory match `netlify.toml`.
4. Add environment variables only when those services exist.

Desktop install: open the production preview in Chrome or Edge and use the install icon in the address bar. Phone install depends on the browser. Android Chrome can install from the menu. iPhone Safari uses Share, then Add to Home Screen, and its offline behaviour is more limited than Chrome.

## Known limitations

- No accounts, roles, or row-level security yet.
- Audio clips are 8 seconds long.
- Sermon pages do not yet have transcripts or chapters.
- Search is text matching. It is not semantic search.
- Humming recognition is not built yet.
- Chart rankings are stored with the catalogue.
- The service worker caches the app shell, not the audio files.
- Offline listening for chosen tracks is not built yet.
- Volume is shown on wider screens because many phones keep volume on the hardware buttons.
