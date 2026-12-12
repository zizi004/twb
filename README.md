# TWB Sound

Find the sound. Hear the message. Grow in faith.

TWB Sound is a mobile-first Progressive Web App for discovering Christian music, hymns, sermons, and Bible teachings.

## What works today

- Home, Discover, Search, Charts, and Library.
- Search by title, artist, church, topic, Scripture reference, lyrics, or a line from a transcript.
- Find by feeling. Songs and messages are listed separately. Matches are ranked by a meaning model prepared for this catalogue. A wider recognition service is not called.
- Hum or sing a melody. A close melody in this catalogue is matched on the device. If nothing here is close, and the recognition service is connected, the clip is sent to name music outside this catalogue, then discarded. Those outside names cannot be played here.
- A player that keeps playing while you change pages. It supports play, pause, seek, next, previous, speed, shuffle, and repeat.
- Save, follow, playlists, and listening position. Signed out, they stay on this device. Signed in, they are stored with the account.
- Charts with a week and month toggle. Both lists count play starts recorded by the app, one per person per day. They are not a certified chart.
- Download a track onto this device and play it while offline. Saving shows progress, a failed save can be tried again, and Library shows how much audio is kept.
- Installable PWA shell: manifest, service worker, and an offline page.
- Studio for a creator, church, or admin to submit audio for review. A waiting submission's words can be corrected. The audio file stays the same, and this does not publish the track. An admin approves roles and publishes drafts. Recorded earnings are amounts an admin writes down. The app does not send payouts.
- Sign-in, account creation, and sign-out when a Supabase project is connected. Without one, listening continues and the sign-in form explains that accounts are not connected.
- The app runs with no Supabase project and no API keys. Published catalogue rows replace the built-in catalogue once the public URL and anon key are set.

## Catalogue

Artists, churches, lyrics, and audio live in the repository and in `supabase/seed.sql`. Scripture fields are citations. Week and month charts count recorded play starts. Recent searches stay in the browser. After sign-in, saves, follows, playlists, and listening position are stored with that account. They are copied from this device only when the account library is empty. Until then they stay on the device.

## What comes next

1. The admin account is `keeper@twbsound.app`. Held in the Quiet has been published from the review queue.
2. Feeling search ranks this catalogue with a meaning model and does not call out to a service. Humming can name music outside this catalogue only when the recognition service keys are set.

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
| `VITE_AUTH0_DOMAIN` | Google sign-in button | Yes |
| `VITE_AUTH0_CLIENT_ID` | Google sign-in button | Yes, this is the public client id |
| `SUPABASE_SERVICE_ROLE_KEY` | `social-session` function only | No |
| `ACRCLOUD_HOST` | `recognize-hum` function only | No |
| `ACRCLOUD_ACCESS_KEY` | `recognize-hum` function only | No |
| `ACRCLOUD_ACCESS_SECRET` | `recognize-hum` function only | No |

A fresh copy leaves the public values blank and keeps listening from the built-in catalogue. This project's public site already has those two values in the Netlify dashboard. Do not put private keys in any `VITE_` variable. Do not commit `.env`. Do not mark the publishable key as a Netlify secret, because the browser build includes it.

`netlify.toml` does not contain secrets.

Google sign-in is an extra way onto the same account. The button is shown only when both Auth0 values are set. After Google, the `social-session` function checks the token and opens a Supabase session, so the library, role, and email password stay with that account. A Google sign-in does not replace an existing password. A person who is new to the site does not get a password to type. Apple sign-in is not shown, because it needs an Apple Developer team id and key.

## Database

The running app reads `src/data/catalogue.ts` until `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set. Then it reads published rows from Supabase.

SQL lives in `supabase/migrations/20261212010000_initial.sql`. `supabase/seed.sql` loads the same artists, churches, and audio. Apply both in the Supabase SQL editor, or with the Supabase CLI, before turning on the environment variables.

Row level security is on every table. Visitors can read published catalogue rows. A signed-in person can change only their own profile name, saves, follows, playlists, and listening position. Creating a draft requires a creator, church, or admin role. Publishing a row and changing a role require an admin. The first signed-in person can take the admin role once, from Studio, and only while no admin exists. Later role changes stay with an admin. Audio submissions go in the public `tracks` bucket, 8 MB maximum. The browser never receives the service role key.

`supabase/migrations/20261212030000_studio.sql` adds review requests, recorded earnings, play counts, and the audio bucket. It has been applied on the `twbsound` project. It does not turn on a paid add-on.

## Audio files

Regenerate the melodies and icons with:

```bash
npm run generate:samples
```

Run that from the project root. It writes `public/audio/*.wav` and `public/icons/*.png`.

## Tests

`npm test` covers search, lyric matching, melody matching, recommendations, playlist rules, downloads, studio rules, audio files, and the main listener screens. External services are not called.

## Git and Netlify

Recommended branches:

- `main` for the stable app
- `feature/...` for a feature
- `fix/...` for a bug fix

Do not commit `.env`, `node_modules`, or `dist`.

The GitHub repository is [zizi004/twb](https://github.com/zizi004/twb). The public site is [twbsound.netlify.app](https://twbsound.netlify.app). The Netlify build command is `npm run build`. The publish directory is `dist`. Client routes redirect to `index.html`. A GitHub Actions workflow in `.github/workflows/ci.yml` runs typecheck, lint, test, and build on pushes to `main`.

The public site uses the same Supabase project as a local `.env`. A browser that already had the app open may keep the previous copy until it accepts the update banner.

Desktop install: open the production preview in Chrome or Edge and use the install icon in the address bar. Phone install depends on the browser. Android Chrome can install from the menu. iPhone Safari uses Share, then Add to Home Screen, and its offline behaviour is more limited than Chrome.

## Known limitations

- Sign-in needs the two public Supabase values. They are set on the public site. Without them, saves stay in that browser. A signed-in library does not absorb saves already stored on a device when the account already has its own.
- The admin account is `keeper@twbsound.app`. Change that password when you want a different one.
- Roles exist in the database. The account screen shows the role and does not let a listener change it.
- Catalogue clips are 48 seconds. A new submission can be longer, up to 8 MB.
- Sermon and teaching pages include an approved summary, chapters, and transcript. A chapter starts playback at that moment.
- Feeling search ranks this catalogue with a meaning model. It does not call a service when you search.
- Humming matches songs, hymns, and worship in this catalogue on the device. A close match stays there. If nothing here is close, the `recognize-hum` function can ask a humming catalogue outside TWB Sound. That needs the three server values. An outside name is shown and cannot be played here. Feeling search does not use that service.
- Week and month charts count recorded play starts, one per person per day. They are not a certified chart. A period with no plays stays empty.
- The service worker caches the app shell. Chosen downloads are kept separately on the device and can play offline.
- A submitted sermon does not receive a generated summary or transcript.
- Volume is shown on wider screens because many phones keep volume on the hardware buttons.
