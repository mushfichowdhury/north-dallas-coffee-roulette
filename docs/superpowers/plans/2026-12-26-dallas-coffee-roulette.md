# North Dallas Coffee Roulette Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A phone-first site where friends filter coffee shops in 13 cities north of Dallas, lock in a shortlist, and spin a fair wheel to pick one.

**Architecture:** A React single-page app holds shops in memory and does all filtering and drawing with pure functions. Small server functions check a shared passcode and call Google Places with a private key. With no key, the same functions return labeled sample shops.

**Tech Stack:** Vite, React, TypeScript, Tailwind 4, Vitest, Testing Library, Playwright, axe, Vercel Functions.

**Spec:** `docs/superpowers/specs/2026-12-26-dallas-coffee-roulette-design.md`

## Global Constraints

- Project root: the `north-dallas-coffee-roulette` repository; work on `main`. Node 22.
- Majors: vite 8, react 19, tailwindcss and @tailwindcss/vite 4, vitest 5, typescript 7, @vitejs/plugin-react 6. Pin `@playwright/test` to exactly `1.63.0` (matches the installed browser; never run `playwright install`). Run Playwright with `--trace off`.
- Colors: cream `#F2E7CB`, rust `#C54F2D`, gold `#EEBF43`, sage `#94B38A`, brown `#4A2A1A`, plus white for text on rust. No other hues.
- Text on cream, gold and sage is brown; on brown it is cream; on rust it is white. Never brown text on rust, or gold/sage text on cream. Put a cream edge where brown meets rust.
- Google content (names, scores, hours, addresses, photos) stays in memory. Never write it to localStorage, sessionStorage, a database, a file or logs. All API responses send `Cache-Control: no-store`.
- Location travels in a POST body, never a URL. Never log it.
- Secrets are server-only: `GOOGLE_PLACES_KEY`, `APP_PASSCODE`, `SESSION_SECRET`. Never prefix one with `VITE_`.
- Show "Google Maps" wherever live results appear (Roboto or sans-serif, 12-16px, never wrapped or translated). Credit photo authors with a link.
- WCAG 2.1 AA, 44px touch targets, full keyboard use, reduced motion respected.
- Every shop on the locked shortlist has equal odds.
- No wifi filter. No accounts, maps, history or favorites.
- Commit messages end with the session's attribution lines.

## Review Focus

1. Several branches of one chain share a name: list, wheel key and result must show the street address so people can tell them apart. (Task 7, 9)
2. Spin is double-tapped: exactly one draw happens and the winner doesn't change mid-spin. (Task 7)
3. Cities change while an earlier search is still loading: late results from the old choice must not appear. (Task 6)
4. The passcode session expires mid-visit: return to the passcode screen, then resume with the chosen cities and filters intact. (Task 6)
5. "Not this one" is used until one or no shops remain: one is offered directly; none returns to filters with an explanation. (Task 6)

## File Structure

| Path | Responsibility |
|---|---|
| `src/domain/types.ts` | Shared shop, filter and API types |
| `src/domain/cities.ts` | 13 cities, search rectangles, splitting |
| `src/domain/hours.ts` | Open-now logic |
| `src/domain/filters.ts` | Matching, sorting, most-restrictive filter |
| `src/domain/draw.ts` | Secure random, fair draw, wheel math |
| `server/session.ts` | Signed cookie and passcode check |
| `server/google.ts` | Google requests and mapping to `Shop` |
| `server/sample.ts` | Sample shops |
| `server/handlers.ts` | HTTP handlers for all routes |
| `api/{session,shops,photo}.ts` | Thin Vercel entries exporting the handlers |
| `dev/apiPlugin.ts` | Runs the same handlers inside Vite dev and preview |
| `src/app/{client,state,useShops}.ts` | API calls, reducer, progressive loading |
| `src/screens/*.tsx` | Passcode, Cities, Filter, Spin, Result, Privacy |
| `src/components/*.tsx` | Wheel, WheelKey, ShopRow, FilterSheet, GoogleCredit, SampleBanner |
| `e2e/journey.spec.ts` | Phone-size journey and accessibility checks |

---

### Task 1: Project, shop types and filters

**Files:** Create Vite scaffold files, `.gitignore`, `.env.example`, `src/domain/{types,hours,filters}.ts`; test `src/domain/{hours,filters}.test.ts`

**Interfaces (produces):**

```ts
type CityId = 'flower-mound'|'lewisville'|'carrollton'|'the-colony'|'frisco'|'plano'|'addison'
  |'allen'|'mckinney'|'richardson'|'coppell'|'farmers-branch'|'little-elm'
type Amenity = 'outdoorSeating'|'allowsDogs'|'goodForGroups'|'parking'|'restroom'|'liveMusic'|'servesBreakfast'|'dineIn'
type LatLng = { lat: number; lng: number }
type OpenInterval = { open: string; close: string }           // UTC ISO; close is exclusive
type ShopPhoto = { name: string; authorName: string; authorUrl: string; sourceUrl: string }
type Shop = {
  id: string; name: string; city: CityId; address: string; location: LatLng
  rating: number|null; reviewCount: number|null; price: 1|2|3|4|null
  hours: OpenInterval[]|null                                    // null = unknown
  amenities: Record<Amenity, boolean|null>                      // null = unknown
  mapsUrl: string; photo: ShopPhoto|null
}
type Filters = {
  minRating: 4.0|4.3|4.5|4.7|null; minReviews: 50|200|500|null; prices: (1|2|3|4)[]
  open: 'any'|'now'|'hour'; maxMiles: 1|3|5|10|null; amenities: Amenity[]; confirmedOnly: boolean
}
type Context = { now: Date; here: LatLng|null }
type FilterKey = Exclude<keyof Filters, 'confirmedOnly'>
type Sort = 'rating'|'reviews'|'distance'

NO_FILTERS: Filters
openStatus(shop: Shop, now: Date): { open: boolean|null; closesAt: Date|null }
opensForAnother(shop: Shop, now: Date, minutes: number): boolean|null
milesBetween(a: LatLng, b: LatLng): number
filterShops(shops: Shop[], f: Filters, c: Context): Shop[]
sortShops(shops: Shop[], s: Sort, c: Context): Shop[]
mostRestrictive(shops: Shop[], f: Filters, c: Context): FilterKey|null
```

- [ ] **Step 1: Scaffold.** Vite React TypeScript files written around the existing `docs/` and `README.md`, Tailwind through its Vite plugin, Vitest with jsdom. Scripts: `dev`, `build` (typecheck then bundle), `test` (`vitest run`), `e2e`. Ignore `.env*` except `.env.example`, `node_modules`, `dist`, `.vercel`, `test-results`. `.env.example` lists the three secret names with empty values.
- [ ] **Step 2: Write failing tests** using a `makeShop(overrides)` helper in `src/test/makeShop.ts` whose defaults are rating 4.5, 100 reviews, price 2, all amenities true.

```ts
// hours: interval 2026-12-26T23:00Z to 2026-12-27T07:00Z (5pm to 1am in Dallas)
expect(openStatus(late, new Date('2026-12-27T06:30Z')).open).toBe(true)
expect(openStatus(late, new Date('2026-12-27T07:00Z')).open).toBe(false)
expect(openStatus(makeShop({ hours: null }), now).open).toBeNull()
expect(opensForAnother(late, new Date('2026-12-27T06:00Z'), 60)).toBe(true)
expect(opensForAnother(late, new Date('2026-12-27T06:01Z'), 60)).toBe(false)

// filters; ids() maps the result to shop ids
expect(ids({ minRating: 4.5 }, [r44, r45, rNull])).toEqual(['r45', 'rNull'])
expect(ids({ minRating: 4.5, confirmedOnly: true }, [r44, r45, rNull])).toEqual(['r45'])
expect(ids({ prices: [1, 3] }, [p1, p2, p3])).toEqual(['p1', 'p3'])
expect(ids({ amenities: ['allowsDogs'] }, [dogYes, dogNo, dogUnknown])).toEqual(['dogYes', 'dogUnknown'])
expect(ids({ amenities: ['allowsDogs', 'parking'] }, [dogYesParkingNo])).toEqual([])
expect(ids({ maxMiles: 1 }, [far], { here: null })).toEqual(['far'])
expect(ids({ maxMiles: 1 }, [far], { here: plano })).toEqual([])
expect(mostRestrictive([r40Patio], { ...NO_FILTERS, minRating: 4.7, minReviews: 50 }, c)).toBe('minRating')
expect(mostRestrictive([], { ...NO_FILTERS, minRating: 4.7 }, c)).toBeNull()
```

  Add one boundary test each for `minReviews`, `open: 'now'` and `open: 'hour'`, and a sort test per `Sort` value with nulls last and name as tie-break.
- [ ] **Step 3: Run** `npm test`. Expected: FAIL, modules missing.
- [ ] **Step 4: Implement.** Each filter yields yes, no or unknown; drop "no", and drop "unknown" only with `confirmedOnly`. `mostRestrictive` returns the single active filter whose removal gives the most matches, or null if none gives any.
- [ ] **Step 5: Run** `npm test && npm run build`. Expected: PASS and a clean build.
- [ ] **Step 6: Commit** docs, scaffold and domain: `feat: add project, shop model and filters`

### Task 2: Fair draw and wheel math

**Files:** Create `src/domain/draw.ts`; test `src/domain/draw.test.ts`

**Interfaces (produces):**

```ts
type RandomInt = (maxExclusive: number) => number
type Draw = { winner: Shop; wheel: Shop[]; winnerIndex: number }
type SliceColor = 'rust'|'gold'|'sage'|'cream'
secureRandomInt: RandomInt
drawShop(shortlist: Shop[], random?: RandomInt): Draw     // throws RangeError below 2 shops
landingRotation(current: number, winnerIndex: number, count: number, turns?: number): number // turns = 5
sliceColors(count: number): SliceColor[]
```

- [ ] **Step 1: Write failing tests**

```ts
for (const n of [2, 5, 12, 23]) {                       // seeded generator, 2,000 draws per shop
  expect(new Set(winners).size).toBe(n)
  for (const count of counts) expect(Math.abs(count / draws - 1 / n)).toBeLessThan(0.25 / n)
}
expect(d.wheel).toHaveLength(Math.min(n, 12))
expect(new Set(d.wheel.map(s => s.id)).size).toBe(d.wheel.length)
expect(d.wheel[d.winnerIndex]).toBe(d.winner)
expect(() => drawShop([one])).toThrow(RangeError)

for (let count = 2; count <= 12; count++) for (let i = 0; i < count; i++) for (const current of [0, 1234.5]) {
  const end = landingRotation(current, i, count)
  const pointerAngle = ((360 - (end % 360)) % 360)      // slice 0 starts at top, clockwise
  expect(Math.floor(pointerAngle / (360 / count))).toBe(i)
  expect(end - current).toBeGreaterThanOrEqual(5 * 360)
}
for (let n = 2; n <= 12; n++) sliceColors(n).forEach((c, i, all) => expect(c).not.toBe(all[(i + 1) % n]))
```

- [ ] **Step 2: Run** `npx vitest run src/domain/draw.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** `secureRandomInt` uses `crypto.getRandomValues` with rejection sampling, not plain modulo. Pick the winner first, sample up to 11 others, then shuffle positions. Land on the slice center. Colors cycle rust, gold, sage, cream; when `count % 4 === 1`, the last slice is gold.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add fair draw and wheel math`

### Task 3: Passcode session

**Files:** Create `server/session.ts`, `server/handlers.ts`, `api/session.ts`; test `server/session.test.ts`

**Interfaces (produces):**

```ts
type Env = { GOOGLE_PLACES_KEY?: string; APP_PASSCODE?: string; SESSION_SECRET?: string }
type ApiError = { error: 'unauthorized'|'wrong_passcode'|'too_many_tries'|'bad_request'|'daily_limit'|'google_failed'|'not_configured' }
type SessionInfo = { authed: boolean; sample: boolean }
createSession(secret: string, now: Date): string            // Set-Cookie value
hasSession(req: Request, env: Env, now: Date): boolean
handleSession(req: Request, env: Env, now?: Date): Promise<Response>
// GET -> SessionInfo; POST { passcode } -> SessionInfo and cookie
```

- [ ] **Step 1: Write failing tests**
  - Correct passcode: 200 and a cookie containing `HttpOnly`, `Secure`, `SameSite=Lax`, `Max-Age=2592000`.
  - Wrong passcode: 401 `wrong_passcode`, no cookie. The sixth wrong try within 15 minutes from one address: 429 `too_many_tries`.
  - A changed signature, or a cookie 30 days and 1 second old, gives `authed: false`.
  - With `GOOGLE_PLACES_KEY` set but no passcode or secret: 500 `not_configured`, and `hasSession` is false.
  - With no key and no passcode: `{ authed: true, sample: true }`.
  - Malformed JSON: 400 `bad_request`.
- [ ] **Step 2: Run** `npx vitest run server/session.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** HMAC-SHA256 over the expiry using `node:crypto`; compare SHA-256 digests with `timingSafeEqual`. Try counts live in memory per server instance: this slows guessing but isn't absolute, so the README asks for a passcode of at least 12 characters. `api/session.ts` exports `GET` and `POST`.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add shared passcode`

### Task 4: Google shop search

**Files:** Create `src/domain/cities.ts`, `server/google.ts`, `api/shops.ts`, `api/photo.ts`; modify `server/handlers.ts`; test `src/domain/cities.test.ts`, `server/google.test.ts`, `server/handlers.test.ts`

**Interfaces:**
- Consumes: `Shop`, `CityId`, `Env`, `ApiError`, `hasSession`
- Produces:

```ts
type Rect = { south: number; west: number; north: number; east: number }
type City = { id: CityId; name: string; rect: Rect; grid: 1|2 }   // 2 = split 2 by 2
CITIES: City[]
searchRects(city: City): Rect[]
rectAround(center: LatLng, miles: number): Rect
type ShopsRequest = { city: CityId } | { near: LatLng }
type ShopsResponse = { shops: Shop[]; mayBeIncomplete: boolean; sample: boolean }
searchGoogle(rects: Rect[], key: string, fetcher?: typeof fetch): Promise<{ places: GooglePlace[]; mayBeIncomplete: boolean }>
toShop(p: GooglePlace): Shop|null
handleShops(req: Request, env: Env, fetcher?: typeof fetch): Promise<Response>   // POST ShopsRequest
handlePhoto(req: Request, env: Env, fetcher?: typeof fetch): Promise<Response>   // GET ?name= -> { url }
```

City rectangles from the US Census (south, west, north, east):

| City | Rectangle | Grid |
|---|---|---|
| Flower Mound | 32.982, -97.234, 33.091, -97.028 | 1 |
| Lewisville | 32.985, -97.046, 33.101, -96.866 | 1 |
| Carrollton | 32.918, -96.958, 33.055, -96.835 | 1 |
| The Colony | 33.047, -96.960, 33.137, -96.843 | 1 |
| Frisco | 33.081, -96.923, 33.219, -96.733 | 2 |
| Plano | 32.997, -96.860, 33.125, -96.613 | 2 |
| Addison | 32.933, -96.856, 32.987, -96.808 | 1 |
| Allen | 33.071, -96.737, 33.158, -96.609 | 1 |
| McKinney | 33.125, -96.768, 33.306, -96.539 | 2 |
| Richardson | 32.923, -96.769, 33.005, -96.613 | 2 |
| Coppell | 32.923, -97.032, 32.993, -96.933 | 1 |
| Farmers Branch | 32.896, -96.938, 32.953, -96.821 | 1 |
| Little Elm | 33.134, -96.977, 33.246, -96.882 | 1 |

- [ ] **Step 1: Write failing tests**
  - 13 cities; split rectangles exactly cover the original; total rectangles are 25, so at most 75 requests.
  - The request is `POST https://places.googleapis.com/v1/places:searchText` with `textQuery: 'coffee shop'`, `pageSize: 20`, `regionCode: 'US'` and `locationRestriction.rectangle`. The key is in `X-Goog-Api-Key`, never the URL.
  - Follows `nextPageToken` for at most 3 pages. Exactly 60 results sets `mayBeIncomplete`. A place in two rectangles appears once.
  - `toShop` returns null for closed shops, an unlisted city, primary type `internet_cafe` or `cafeteria`, or types without any of `coffee_shop`, `coffee_roastery`, `coffee_stand`, `cafe`.
  - Price levels INEXPENSIVE to VERY_EXPENSIVE map to 1 to 4; FREE or missing maps to null. Missing amenities are null. Parking is true if any option is true, false if options exist but all are false, null if absent.
  - Dallas hours convert to UTC, including across the 2027-03-14 clock change and for a shop open 24 hours.
  - `{ city: 'plano' }` returns only Plano shops. `near` covers 5 miles, drops anything farther than 5 miles, and drops unlisted cities.
  - No session: 401 before any Google request. Invalid city or coordinates: 400.
  - Google's daily quota error: 429 `daily_limit`. Any other failure: 502 `google_failed`. No response contains the key.
  - Photo names not matching `^places/[\w-]+/photos/[\w-]+$` give 400 with no Google request.
- [ ] **Step 2: Run** `npx vitest run src/domain/cities.test.ts server`. Expected: FAIL.
- [ ] **Step 3: Implement.** Field mask: `nextPageToken` and, under `places.`: `id, displayName, formattedAddress, addressComponents, location, types, primaryType, businessStatus, rating, userRatingCount, priceLevel, currentOpeningHours, outdoorSeating, allowsDogs, goodForGroups, parkingOptions, restroom, liveMusic, servesBreakfast, dineIn, googleMapsUri, photos`. City comes from the `locality` address component. Use `currentOpeningHours` because it includes holiday changes. Photos use `/{name}/media?maxWidthPx=800&skipHttpRedirect=true` and return `photoUri`. Fetch rectangles in parallel and pages in order.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add live coffee shop search`

### Task 5: Sample shops and local server

**Files:** Create `server/sample.ts`, `dev/apiPlugin.ts`; modify `server/handlers.ts`, `vite.config.ts`; test `server/sample.test.ts`

**Interfaces (produces):** `sampleShops(now: Date): Shop[]`; `apiPlugin(env: Env): Plugin`, serving `/api/session`, `/api/shops` and `/api/photo` in dev and preview.

- [ ] **Step 1: Write failing tests:** at least 4 shops per city (52 total); every name starts with "Sample"; the set includes unknown rating, price, hours and amenities, one shop open past midnight, and two same-named shops at different addresses. With no key, `handleShops` returns `sample: true` and never calls the fetcher.
- [ ] **Step 2: Run** `npx vitest run server/sample.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** both. Generate the shops deterministically. The plugin converts Node requests to `Request` and writes back `Response`, including cookies.
- [ ] **Step 4: Verify** `npm test` passes. Then with `npm run dev` running, `curl -s localhost:5173/api/session` prints `{"authed":true,"sample":true}`.
- [ ] **Step 5: Commit** `feat: add sample shops and local API`

### Task 6: App state and loading

**Files:** Create `src/app/{client,state,useShops}.ts`; test `src/app/{state,useShops}.test.ts`

**Interfaces (produces):**

```ts
type Screen = 'passcode'|'cities'|'filter'|'spin'|'result'
type Place = { kind: 'cities'; ids: CityId[] } | { kind: 'near'; here: LatLng }
type State = {
  screen: Screen; sample: boolean; place: Place|null; here: LatLng|null
  shops: Shop[]; loading: CityId[]; failed: CityId[]; loadError: ApiError['error']|null; mayBeIncomplete: boolean
  filters: Filters; sort: Sort; removed: string[]; locked: Shop[]; draw: Draw|null; notice: 'none_left'|null
}
type Action =
  | { type: 'signedIn'; sample: boolean } | { type: 'sessionExpired' }
  | { type: 'choosePlace'; place: Place } | { type: 'loaded'; city: CityId|null; res: ShopsResponse }
  | { type: 'loadFailed'; city: CityId|null; error: ApiError['error'] } | { type: 'locate'; here: LatLng }
  | { type: 'setFilters'; filters: Filters } | { type: 'setSort'; sort: Sort }
  | { type: 'remove'; id: string } | { type: 'restoreAll' }
  | { type: 'lockIn'; shops: Shop[] } | { type: 'spin'; draw: Draw } | { type: 'reveal' }
  | { type: 'notThisOne' } | { type: 'goTo'; screen: Screen }
reduce(state: State, action: Action): State
useShops(state: State, dispatch: Dispatch<Action>): { retry(): void }
getSession(): Promise<SessionInfo>; signIn(passcode: string): Promise<SessionInfo>
fetchShops(req: ShopsRequest, signal: AbortSignal): Promise<ShopsResponse>; fetchPhoto(name: string): Promise<string>
```

- [ ] **Step 1: Write failing tests**
  - Cities load at most 3 at a time; each adds its shops on arrival without duplicates.
  - One failed city keeps the others. Retry requests only failed cities. `daily_limit` stops cities not yet started.
  - **Review Focus 3:** choose Plano, then Allen before Plano resolves; only Allen shops appear.
  - **Review Focus 4:** a 401 shows passcode; signing in returns to filter with `place`, `filters` and `removed` unchanged, then loads the missing cities.
  - Changing filters or moving between screens makes no request.
  - `lockIn` with 1 shop goes to result with that shop as winner; with 2 or more it goes to spin.
  - **Review Focus 5:** `notThisOne` with 3 locked leaves 2 and returns to spin; with 2 it shows the last shop on result; with 1 it goes to filter with `notice: 'none_left'`.
  - After a complete run, `localStorage` and `sessionStorage` are empty.
- [ ] **Step 2: Run** `npx vitest run src/app`. Expected: FAIL.
- [ ] **Step 3: Implement.** Abort old requests when the place changes and ignore late results. Track sign-in return with the current `place`. For a single remaining shop, `draw` is `{ winner, wheel: [winner], winnerIndex: 0 }`.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add app state and progressive loading`

### Task 7: Wheel screen, then your review

> Revised after review: clean and modern look, shop names on the slices, pointer at 3 o'clock, wheel dealt before the spin. The spec has the current design and overrides the steps below.

**Files:** Create `src/index.css` theme, `src/components/{Wheel,WheelKey,SampleBanner}.tsx`, `src/screens/SpinScreen.tsx`; modify `src/App.tsx`; test `src/screens/SpinScreen.test.tsx`

**Interfaces:**
- Consumes: `drawShop`, `landingRotation`, `sliceColors`, `State`, `Action`
- Produces: `<Wheel draw={Draw|null} preview={Shop[]} onLanded={() => void} />`, `<WheelKey shops={Shop[]} />`, `<SpinScreen state dispatch random? />`, and Tailwind colors `cream`, `rust`, `gold`, `sage`, `brown`

- [ ] **Step 1: Use `frontend-design:frontend-design`** to settle type, spacing and the wheel drawing within the approved direction: hand-painted roadside sign, one showpiece wheel, spoon pointer. Self-host the fonts.
- [ ] **Step 2: Write failing tests**
  - Shows "23 shops in. Equal odds." and "12 of 23 on this wheel".
  - **Review Focus 1:** two shops with one name show different street addresses in the key.
  - **Review Focus 2:** two quick clicks on Spin call `random` for only one draw and dispatch `spin` once.
  - "Edit shortlist" returns to filters with everything kept. "Skip" reveals immediately. Reduced motion never rotates and reveals the winner.
  - The winner's name is announced through a polite live region only after landing.
- [ ] **Step 3: Run** `npx vitest run src/screens/SpinScreen.test.tsx`. Expected: FAIL.
- [ ] **Step 4: Implement.** SVG wheel with numbers on slices, 4-second CSS rotation easing to a stop, and names in the numbered key. Choose the visible 12 at draw time; before the first spin, show a preview of the first 12.
- [ ] **Step 5: Verify** tests pass, then take screenshots at 390x844 and 1280x800 before, during and after a spin. Check them against `design:design-critique` and fix what it finds.
- [ ] **Step 6: Commit** `feat: add roulette wheel`
- [ ] **Step 7: STOP. Send the screenshots to the user and wait for approval of the look before Task 8.**

### Task 8: Passcode and city screens

**Files:** Create `src/screens/{PasscodeScreen,CitiesScreen,PrivacyScreen}.tsx`; modify `src/App.tsx`; test `src/screens/{PasscodeScreen,CitiesScreen}.test.tsx`

**Interfaces:** Consumes `signIn`, `CITIES`, `Action`. Each screen takes `{ state, dispatch }`.

- [ ] **Step 1: Use `design:ux-copy`** on all screen text, keeping the spec's fixed phrases.
- [ ] **Step 2: Write failing tests**
  - A wrong passcode shows a linked error and keeps the typed value; too many tries says to wait 15 minutes.
  - Selecting Plano and Frisco enables "Find coffee" and dispatches both. With none selected it is disabled.
  - "All cities" asks for confirmation, saying it can use up to 75 of the month's 1,000 free searches.
  - Location refusal, or no answer within 10 seconds, shows a message and leaves the city list usable.
  - The privacy page is reachable without a passcode and links to Google's terms and privacy policy.
- [ ] **Step 3: Run** those tests. Expected: FAIL. **Step 4: Implement** in the approved style. **Step 5: Run again.** Expected: PASS.
- [ ] **Step 6: Commit** `feat: add passcode and city choice`

### Task 9: Filter screen

**Files:** Create `src/screens/FilterScreen.tsx`, `src/components/{ShopRow,FilterSheet,GoogleCredit}.tsx`; modify `src/App.tsx`; test `src/screens/FilterScreen.test.tsx`

**Interfaces:** Consumes `filterShops`, `sortShops`, `mostRestrictive`, `openStatus`, `useShops`. Produces `<GoogleCredit sample={boolean} />`, which renders nothing for sample data.

- [ ] **Step 1: Write failing tests**
  - Every filter choice in the spec is present; distance is disabled until location is shared.
  - The count and the "Lock in 23 shops" button update together; one match reads "Go with this one".
  - Unknown details show "?" with the accessible text "unknown". "Confirmed only" hides those shops.
  - **Review Focus 1:** every row shows its street address.
  - Remove hides a row and moves focus sensibly; Restore brings it back.
  - No matches offers "Remove" plus the most restrictive filter's name, or "Clear all filters" when none is returned.
  - Messages for loading progress, missing cities with Retry, `mayBeIncomplete`, `none_left`, "Couldn't load shops" and "We've used today's searches. Try again tomorrow."
  - Near me with no results links back to cities.
  - Open-now results refresh each minute without a request.
  - "Google Maps" shows with live results.
- [ ] **Step 2: Run** the test file. Expected: FAIL. **Step 3: Implement**; the filter sheet is a native `<dialog>`. **Step 4: Run again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: add filters and shortlist`

### Task 10: Result screen

**Files:** Create `src/screens/ResultScreen.tsx`; modify `src/App.tsx`; test `src/screens/ResultScreen.test.tsx`

**Interfaces:** Consumes `State.draw`, `fetchPhoto`, `GoogleCredit`.

- [ ] **Step 1: Write failing tests**
  - Shows name, rating, review count, price, today's Dallas hours and address; missing values read "Not listed".
  - "Get directions" opens `https://www.google.com/maps/dir/?api=1&destination=<name and address>&destination_place_id=<id>`; for sample shops it is replaced by "Sample shop".
  - "Spin again" keeps the shortlist and is hidden when one shop remains. "Not this one" dispatches `notThisOne`.
  - One photo request per winner. The photo links its author and source. A failed photo leaves the rest intact.
  - Focus moves to the winner's name on arrival.
- [ ] **Step 2: Run** the test file. Expected: FAIL. **Step 3: Implement** in the approved clean style, on a brown background with the winner in gold. **Step 4: Run again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: add result screen`

### Task 11: Whole journey and accessibility

**Files:** Create `playwright.config.ts`, `e2e/journey.spec.ts`; modify whatever the checks expose

- [ ] **Step 1: Write browser tests** at 390x844 against the built preview in sample mode:
  - Plano and Frisco, 4.3+, lock in, spin, result, "Not this one", second result.
  - The same journey by keyboard only, and again with reduced motion.
  - axe reports no violations on every screen.
  - No sideways scrolling at 320px.
  - With a fake `GOOGLE_PLACES_KEY` and no cookie, `/api/shops` returns 401.
- [ ] **Step 2: Run** `npm run build && npm run e2e -- --trace off`. Fix failures until all pass.
- [ ] **Step 3: Check for leaks.** Build with `GOOGLE_PLACES_KEY=leak-check-123`, then `grep -r leak-check-123 dist`. Expected: no output.
- [ ] **Step 4: Run `design:accessibility-review`**, fix AA issues, and rerun all tests.
- [ ] **Step 5: Commit** `test: cover the full journey`

### Task 12: Publishing guide and live check

**Files:** Create `scripts/check-cities.ts`; modify `README.md`; `src/domain/cities.ts` if tuning needs it

- [ ] **Step 1: Write the README:** run locally; create a Google key restricted to Places API (New); set a 100-a-day request quota and a billing alert; confirm the photo price; set the three Vercel variables; choose a passcode of at least 12 characters.
- [ ] **Step 2: Write `scripts/check-cities.ts`:** for each city, print shop count, request count and whether any rectangle hit 60. Print no Google content. It takes city IDs, so tuning can recheck one city at a time.
- [ ] **Step 3: Run a code review** of the whole branch, fix confirmed problems, and rerun `npm test`, `npm run build` and the browser tests.
- [ ] **Step 4: Commit** `docs: add setup and publishing guide`
- [ ] **Step 5: BLOCKED until the user has a Google key.** Run the city check (up to 75 requests). Set `grid: 2` for any city that hits 60, and `grid: 1` for any split city whose total is below 40. Update the cost table and the "up to 75" text if the total changes.
- [ ] **Step 6: BLOCKED until the user has a Vercel account.** Publish only when the user asks.
