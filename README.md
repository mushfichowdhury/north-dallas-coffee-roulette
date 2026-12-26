# North Dallas Coffee Roulette

Filter coffee shops in 13 cities north of Dallas, lock in a shortlist, and spin a
wheel to pick one. Every shop on the shortlist has the same odds.

## Run it

You need Node 22 or newer.

```bash
npm install
npm run dev
```

Without a Google key it uses made-up shops, under a "Sample data" banner.

| Command | Does |
|---|---|
| `npm test` | Unit and screen tests |
| `npm run build` | Type check and production build |
| `npm run e2e -- --trace off` | Browser tests against the build (build first) |
| `npm run check-cities -- plano` | Counts what Google returns for a city; uses paid requests |

## Use real shops

1. In [Google Cloud](https://console.cloud.google.com), create a project, turn on
   billing, and enable **Places API (New)**.
2. Create an API key. Under API restrictions, allow only Places API (New).
3. **Set a daily limit.** On the API's quotas page, set text search requests to 100 a
   day. Set a limit for photo requests too.
4. **Add a billing alert** under Billing, Budgets & alerts. An alert only tells you; the
   daily limit is what stops spending.
5. Copy `.env.example` to `.env.local` and fill it in:

| Setting | Value |
|---|---|
| `GOOGLE_PLACES_KEY` | The key from step 2 |
| `APP_PASSCODE` | What friends type to get in. At least 12 characters |
| `SESSION_SECRET` | A long random value: `openssl rand -base64 32` |

These stay on the server. Never commit them, and never start their names with `VITE_`,
which would put them in the browser. The site won't search Google without a passcode set.

### What it costs

When checked in December 2026, searches had 1,000 free requests a month, then $40 per
1,000. One city uses 3 to 12 requests, and all 13 use up to 75. Each result also loads
one photo, billed separately; check its price on Google's pricing page.

## Publish on Vercel

1. Import this repository in Vercel. It detects Vite and the `api` folder.
2. Add the three settings above as environment variables for Production, marked sensitive.
3. Deploy, open the site, and enter the passcode.

To sign everyone out, change `SESSION_SECRET` and redeploy. Changing only the passcode
leaves people who are already in signed in for up to 30 days.

## Good to know

- Google returns at most 60 shops per search, so big cities are split into 4 searches. If
  one still hits 60, the page says a few may be missing. Set `grid: 2` for that city in
  `src/domain/cities.ts`.
- Google's terms don't allow saving names, scores or hours. They stay in the page's memory
  and are gone on reload.
- Google has no wifi information, so there is no wifi filter.

The design is in `docs/superpowers/specs`, and the build plan is in `docs/superpowers/plans`.
