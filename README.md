# Where should I get coffee from today?

A retro arcade wheel for picking a coffee shop north of Dallas. It has 78 local shops on the
list, and it always lands on "Make it at home".

## Run it

You need Node 22 or newer.

```bash
npm install
npm run dev
```

| Command | Does |
|---|---|
| `npm test` | Unit and screen tests |
| `npm run build` | Type check and production build |
| `npm run e2e -- --trace off` | Browser tests against the build (build first) |

## Change it

- **Shops:** edit the list in `src/shops.ts`. Keep names under 24 characters so they fit on the wheel.
- **Who wins, and what each spin says:** change `WINNER` and `ANSWERS` in the same file.
- **Colors:** the top of `src/index.css`, and `SLICE` in `src/Wheel.tsx` for the wheel.

## Publish

Every push to `main` publishes to GitHub Pages, once the repository is public and
Settings, Pages, Source is set to GitHub Actions.
