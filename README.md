# TWB Sound

Find the sound. Hear the message. Grow in faith.

TWB Sound is a mobile-first Progressive Web App for discovering Christian music, hymns, sermons, and Bible teachings.

## What works today

- Home, Discover, Search, Charts, and Library.
- Search by title, artist, church, topic, Scripture reference, lyrics, or a line from a transcript.
- Find by feeling. Songs and messages are listed separately. Matches come from topics, lyrics, and transcripts. A meaning model is not connected.
- Hum or sing a melody to identify a song, hymn, or worship track in this catalogue. The recording stays on the device.
- A player that keeps playing while you change pages. It supports play, pause, seek, next, previous, speed, shuffle, and repeat.
- Save, follow, playlists, and listening position.
- Charts with a week and month toggle.
- Installable PWA shell: manifest, service worker, and an offline page.
- Sign-in, account creation, and sign-out when a Supabase project is connected. Without one, listening continues and the sign-in form explains that accounts are not connected.
- The app runs with no Supabase project and no API keys. Published catalogue rows replace the built-in catalogue once the public URL and anon key are set.

## Catalogue

Artists, churches, lyrics, and audio live in the repository and in `supabase/seed.sql`. Scripture fields are citations. Chart rankings live in `src/data/charts.ts`. Saves and playlists stay in the browser until an account session is connected.

## What comes next

1. Creator upload, moderation, and an earnings view.
2. Explicit audio downloads for offline listening.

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

Netlify hosts the site. Supabase provides Postgres and Auth when the two public environment variables are set.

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
| `VITE_SUPABASE_URL` | Supabase client | Yes |
| `VITE_SUPABASE_ANON_KEY` | Supabase client | Yes, this is the public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Future server functions only | No |
| Provider API keys | Future server functions only | No |

Leave the public values blank until a Supabase project exists. Do not put private keys in any `VITE_` variable. Do not commit `.env`.

On Netlify, set environment variables in the site dashboard. `netlify.toml` does not contain secrets.

## Database

The running app reads `src/data/catalogue.ts` until `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set. Then it reads published rows from Supabase.

SQL lives in `supabase/migrations/20261212010000_initial.sql`. `supabase/seed.sql` loads the same artists, churches, and audio. Apply both in the Supabase SQL editor, or with the Supabase CLI, before turning on the environment variables.

Row level security is on every table. Visitors can read published catalogue rows. A signed-in person can change only their own profile name, saves, follows, playlists, and listening position. Creating a draft requires a creator, church, or admin role. Publishing a row, reading review jobs, and changing a role require an admin. The browser never receives the service role key.

## Audio files

Regenerate the melodies and icons with:

```bash
npm run generate:samples
```

Run that from the project root. It writes `public/audio/*.wav` and `public/icons/*.png`.

## Tests

`npm test` covers search, lyric matching, melody matching, recommendations, playlist rules, audio files, and the main listener screens. External services are not called.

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

- Live sign-in needs a Supabase project and the two public environment variables. Until then, saves stay in this browser.
- Roles exist in the database. The account screen shows the role and does not let a listener change it.
- Audio clips are 8 seconds long.
- Sermon and teaching pages include an approved summary, chapters, and transcript. A chapter starts playback at that moment.
- Search and feelings match words and topics in the catalogue. A meaning model is not connected.
- Humming matches songs, hymns, and worship in this catalogue. A wider recognition service is not connected.
- Chart rankings are stored with the catalogue.
- The service worker caches the app shell, not the audio files.
- Offline listening for chosen tracks is not built yet.
- Volume is shown on wider screens because many phones keep volume on the hardware buttons.
