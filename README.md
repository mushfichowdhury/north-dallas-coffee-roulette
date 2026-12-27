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
3. **Set a daily limit.** On the [Quotas page](https://console.cloud.google.com/project/_/google/maps-apis/quotas),
   set Places API (New) text search requests to 100 a day and photo requests to 32 a day.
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

Checked in December 2026. Each has 1,000 free requests a month.

| | After the free 1,000 | Used by |
|---|---|---|
| Text search | $40 per 1,000 | One city: up to 3, 6 or 12 requests. All 13: up to 87 |
| Photo | $7 per 1,000 | One per winner |

At 100 searches a day, the most you could pay for searches is about $80 a month. A limit of
32 a day stays within the free amount, but searching all 13 cities may not finish in one day.

## Publish on Vercel

1. Import this repository at [vercel.com/new](https://vercel.com/new) and deploy it with no
   settings. The site opens with made-up shops, which shows that it works.
2. Follow "Use real shops" above, then add the three settings as environment variables for
   Production, marked sensitive.
3. Redeploy, open the site, and enter the passcode.

On Vercel's free plan, a private repository only deploys when the latest commit's author is
the Vercel account owner.

To sign everyone out, change `SESSION_SECRET` and redeploy. Changing only the passcode
leaves people who are already in signed in for up to 30 days.

## Good to know

- Google returns at most 60 shops per search, and pads them with other places, so
  bigger cities are searched in 2 or 4 parts. When a search still hits 60, the page says a
  few may be missing. To search a city in more parts, change its last number in
  `src/domain/cities.ts`. Each part adds up to 3 requests.
- If no winner has a photo, check your key: Google's free demo key leaves photos out.
- Google's terms don't allow saving names, scores or hours. They stay in the page's memory
  and are gone on reload.
- Only shops rated 4.0 and up are listed; lower or unrated ones never leave the server. Shops at
  4.7 and up are labeled "Top rated". Both numbers are in `src/domain/rating.ts`.
- Chains start hidden; tap "No chains" to show them. Google doesn't label chains, so this
  hides only the names listed in `src/domain/chains.ts`, and local shops with several
  locations stay. Add a name there if a chain slips through.
- Google has no wifi information, so there is no wifi filter.

The design is in `docs/superpowers/specs`, and the build plan is in `docs/superpowers/plans`.
