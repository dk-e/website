# website

My personal site — [dann.my](https://dann.my). Next.js, TypeScript, Tailwind, [Bun](https://bun.sh).

```bash
bun install
bun dev          # http://localhost:3000
bun run build
bun run lint
bun run test:travel
```

## Env vars

Nothing is required; features without their vars just stay quiet. Put them in `.env.local`.

| Variable | Used for |
| --- | --- |
| `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `SPOTIFY_REFRESH_TOKEN` | Now playing |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Presence and travel storage |
| `PRESENCE_SECRET` | Auth for `POST /api/presence` |
| `LOCATION_SECRET` | Auth for `POST`/`DELETE /api/location` |
| `LOCATION_HOME`, `LOCATION_HOME_RADIUS_KM` | Optional `lat,lng` of home and a radius (default 20 km); updates inside it show as Leeds |
| `TRAVEL_ADMIN_PASSWORD` | Travel editor password (16+ chars) |
| `TRAVEL_REDIS_KEY` | Optional override of the travel key, for preview/test environments |

## Layout

```
app/         pages and API routes
components/  UI
lib/         blog loading, GitHub, Redis, travel model/store/auth
data/        generated map data and landmark metadata
posts/       blog posts (MDX)
scripts/     travel password + map generation
```

## Posts

Drop an `.mdx` file in `posts/` and it appears at `/blog/<filename>`:

```mdx
---
title: hello world
description: my first post
date: "August 12, 2024"
---
```

## Repositories

The homepage lists three public, non-fork repos by most recent push, refreshed hourly with no token. Set `pinnedRepository` in `lib/github.ts` to pin one first (currently `website`), or `null` for none.

## Live location

The passport on the homepage shows the live location on its first page as a "Current location" field linking to Apple Maps, which says "Last seen" once the update is over 12 hours old. In Leeds it shows "Here now" on the home field instead. An iOS Shortcut sends it, so no paid API is needed.

- The server rounds coordinates to one decimal place (about 11 km) before storing or looking them up.
- Anywhere within a big city's radius (London, Manchester, Bangkok, Tokyo… listed in `lib/location/metros.ts`) is published as that city, with no lookup, so suburbs and neighbouring boroughs like Salford read as the city itself.
- Elsewhere, the city is looked up from the rounded point with [OpenStreetMap Nominatim](https://nominatim.org/release-docs/latest/api/Reverse/) at city level, so a village name can't reveal more than the rounding. If the lookup fails, no city is stored and the line stays hidden until the next update.
- `GET /api/location` returns only city, country and the update time, never coordinates.
- The line is hidden when there's no city or country, and after 30 days without an update.
- If `LOCATION_HOME` is set, any update within `LOCATION_HOME_RADIUS_KM` of it is published as Leeds instead (`HOME_AS` in the route), with no lookup.

**Shortcut** (Shortcuts app → new shortcut):

1. **Get Current Location**
2. **Get Contents of URL** → `https://dann.my/api/location`, Method `POST`, Header `Authorization: Bearer <LOCATION_SECRET>`, Request Body `JSON` with these fields. For each one, insert the *Current Location* variable and tap it to pick the property:
   - `latitude` (Number) → Current Location › Latitude
   - `longitude` (Number) → Current Location › Longitude
   - `country` (Text, optional) → Current Location › Country (*Region* on UK English, Apple's "Country or Region"). Only used if the lookup doesn't return a country.

   A `city` field is ignored if sent, so older versions of the Shortcut keep working.

Then in **Automation**, run it on whatever triggers you like (for example *Time of Day* every morning, or *Arrive* at an airport), set to **Run Immediately**. To hide the location, send the same request with Method `DELETE` and no body.

## Travel passport

The homepage shows the passport book open: two pages side by side when there is room, one page on phones. Turn it with the arrows under it, a trackpad swipe, by dragging the page (it follows your finger), or the arrow keys. The first page has the live location, home (Leeds) and the counts; then come stamp pages grouped by continent, with the home country as a home stamp. Away from home, the live location also appears as a stamp; a country that isn't in your visits yet shows as a pending stamp until you add it in the editor. It follows the system light or dark theme. Nothing is saved automatically. The view logic lives in `lib/travel/passport.ts`.

**Editing:** run `bun run travel:password` once (stores a generated password in `.env.local`), restart, and open `/admin/travel`. Add, edit or remove visits, pick the most recent country, preview, then save. In production, set `TRAVEL_ADMIN_PASSWORD` in the host's environment; changing it signs out existing sessions.

**Storage:** visits live in Redis at `travel:passport:v1`. Until the first save, the 16-country list in `lib/travel/model.ts` is shown. Saves are compare-and-set on a revision, so two tabs can't silently overwrite each other. The public `GET /api/travel` is CDN-cached for about a minute. Sign-in is rate limited to 20 attempts per 15 minutes.

**Map:** paths come from [Natural Earth v5.1.2](https://github.com/nvkelso/natural-earth-vector/releases/tag/v5.1.2) (public domain), regenerated with `bun run travel:map` and bundled locally. Overseas territories have their own codes; UK nations count together as GB. Each location has a landmark in `data/travel-landmarks.json` and an illustration at `public/travel-landmarks/<code>.svg`, drawn faintly behind the stamps on the page that has that country.
