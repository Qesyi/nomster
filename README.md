# Nomster

Two people, one meal, no consensus. Nomster gives you a shared deck of nearby restaurants: you each swipe on your own phone, and the moment you both say yes, a match fires on both screens.

**Live:** https://nomster.ameeraqasyah.dev

## What it is

A real-time two-device app built to be cheap to run and hard to abuse: no accounts to create, no server to babysit, and no paid APIs or cards anywhere (free tiers only). Version 2 is a ground-up rebuild of a weekend prototype, driven by what broke in production (see [What changed from v1](#what-changed-from-v1)).

## Features

- Location-based discovery: a random deck of named restaurants and fast-food places from OpenStreetMap (no filters), and a "search a wider area" action when the deck runs dry
- Join by room code, remembered display name, leave-room confirmation, and a liquid-glass UI (light refraction on Chromium, blur elsewhere)
- Drag-to-swipe cards with optimistic updates: the card moves instantly and syncs in the background, rolling back if the write fails
- Live match detection and partner presence over Supabase Realtime, with automatic catch-up after a dropped connection or a sleeping phone
- Undo, keyboard control (←/→/Z), screen-reader labels, and `prefers-reduced-motion` support
- Installable PWA with an offline-capable app shell
- A health check on load: if the backend is unreachable you get a clear "taking a break" screen that retries on its own, not a broken UI

## Architecture

```
Browser (React + TS)
  │  anonymous Supabase auth (every device is a real, RLS-checkable user)
  ├─ Postgres via supabase-js ── row-level security: only room members can read/write a room
  ├─ Realtime (votes, restaurants, presence)
  └─ Edge Functions ── create-room · more-restaurants
                          rate-limit per user, search for places, store a random deck
                          └─ Geoapify Places API (free plan, OpenStreetMap data; key is a server-side secret)
```

Key decisions:

- **No paid API at all.** v1 used Google Places, which needs a billing account; when that account closed, search died with a 403. v2 uses Geoapify's free plan (OpenStreetMap data, no card, hard daily quota, so nothing to bill and nothing to lapse). The trade-off is no ratings or photos (cards are generated gradients) and map coverage that varies by area.
- **Why not the public Overpass API?** I tried it first. The free public servers answered with HTTP 406 and "server too busy", from Supabase and from a normal browser alike, so I swapped to a keyed free service with a published quota. The provider-specific code lives in one small, dependency-free module with its own tests, so swapping again is cheap.
- **Anonymous auth + row-level security** replaces v1's wide-open policies. Joining a room is an RPC (`join_room`) so room codes can't be enumerated; codes are 6 characters from a 32-letter alphabet, generated with a CSPRNG.
- **Matches are computed in the database** (`room_matches`), not duplicated in the client, so there is one source of truth and no race between two phones.
- **Operational hygiene:** a daily cron deletes old rooms, and a scheduled GitHub Action pings the backend so the free-tier project doesn't auto-pause (and alerts you if it's already down).
- **Global daily cap.** Per-user limits can be dodged with new anonymous accounts, so the Edge Functions also enforce a global daily cap on searches, sized under the free plan's daily quota. When it's hit, the app says "back tomorrow".
- **Attribution.** OpenStreetMap data is © OpenStreetMap contributors (ODbL) and the free Geoapify plan asks for "Powered by Geoapify"; both are credited in the app footer.

## What changed from v1

| v1 (weekend prototype) | v2 |
| --- | --- |
| Vanilla JS, one 600-line script | React + TypeScript + Vite, typed, linted, tested |
| API key in the browser | Key lives in Edge Functions |
| Open read/write database policies | Anonymous auth + member-scoped RLS |
| Waited for the network on every swipe | Optimistic swipes, background sync |
| "Get more" re-fetched the same 20 places | Widens the search radius each time |
| Backend paused silently, app just broke | Health check, friendly outage screen, daily keep-alive |
| Paid Google Places API (died when billing closed) | Free OpenStreetMap data, no card, no billing account |
| No tests, no CI | 70+ unit/component tests, CI on every push, auto-deploy |

## Tech stack

React 19, TypeScript, Vite, Framer Motion, Supabase (Postgres, Realtime, Auth, Edge Functions), Geoapify (OpenStreetMap data), Vitest + Testing Library, ESLint, GitHub Actions + Pages, `vite-plugin-pwa`.

Branding: the mascot source art is in `design/`; the in-app logo, favicons and home-screen icons in `public/icons/` are cut from it.

## Try it locally (no accounts needed)

```bash
npm install
npm run dev:demo      # opens a local server; also reachable from your phone on the same Wi-Fi
```

Demo mode swaps the backend for an in-memory fake with sample restaurants and a simulated partner ("Alex") who joins a few seconds in and swipes, so you can see matches, presence and the match screen on your own. Add `?demo_down=1` to the URL to preview the outage screen. Nothing leaves your device.

## Run it yourself

<details>
<summary>Full setup (Supabase + GitHub Pages; no paid accounts needed)</summary>

### 1. Supabase

1. Create a project at supabase.com.
2. **Authentication → Providers → Anonymous Sign-Ins**: turn **on**.
3. Run `supabase/migrations/0001_schema.sql`, `0002_cleanup.sql`, `0003_leave_room.sql`, then `0004_osm.sql` in the SQL editor (or `supabase link` + `supabase db push`).
4. Install the [Supabase CLI](https://supabase.com/docs/guides/cli), then:
   ```bash
   supabase link --project-ref YOUR_REF
   supabase secrets set GEOAPIFY_API_KEY=YOUR_KEY
   supabase functions deploy create-room
   supabase functions deploy more-restaurants
   ```

### 2. Place search (Geoapify)

Create a free account at [geoapify.com](https://www.geoapify.com/) (no card) and copy an API key from the dashboard. It is only ever used server-side, as the `GEOAPIFY_API_KEY` secret above.

### 3. Local development

```bash
cp .env.example .env     # fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm install
npm run dev
npm run check            # lint + typecheck + tests
```

### 4. Deploy

1. Repo **Settings → Pages → Source: GitHub Actions**.
2. Repo **Settings → Secrets and variables → Actions → Variables**: add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (and optionally `VITE_SENTRY_DSN`).
3. Push to `main`. `public/CNAME` sets the custom domain.

</details>

## Known limitations

No persistent accounts (a device is its own identity, so clearing storage means a new identity). No history across rooms. Matching needs two yes-votes, so rooms with more than two people work but don't rank multiple matches. Decks are random (no cuisine or price filters); OpenStreetMap has no ratings or photos, and its coverage and freshness vary by area, so a listing can occasionally be closed or missing. Rooms are deleted 24 hours after everyone has left, or after three days with no activity.
