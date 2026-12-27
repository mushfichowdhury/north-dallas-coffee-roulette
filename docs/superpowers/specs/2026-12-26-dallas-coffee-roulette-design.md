# North Dallas Coffee Roulette: design

Status: approved 2026-12-26. "My call" marks a choice you haven't discussed yet.

## Why
You and your friends want to stop debating where to get coffee. Filter coffee
shops in the suburbs north of Dallas by what matters today, agree on a shortlist, and let a wheel decide.
(The "stop debating" reason is my reading. Correct it if it's wrong.)

**It works if** someone can go from opening the site on a phone to having a
destination in under a minute, and everyone trusts that the spin was fair.

**It fails if** it feels like a directory, the spin seems rigged, or it causes a
surprise bill.

## What you decided
- React and Tailwind.
- Google scores and details, with lots of filters.
- Confirm the shortlist before spinning.
- For you and friends, not the public.
- Live Google search through a small server function.
- Cities north of Dallas only, not Dallas neighborhoods.
- Palette: `#EEBF43`, `#C54F2D`, `#F2E7CB`, `#94B38A`, plus a dark brown (`#4A2A1A`, my pick of shade).

## Not in this version
Accounts, shared live spins, saved history, favorites, an in-app map, reviews,
weighted odds, and shops outside the listed cities (including Dallas itself).

## Approaches considered
1. **Live Google search with a server function (chosen).** Current data and a
   private key. Needs Google billing; full-city searches are slower.
2. **Google from the browser only.** Fewer parts, but the key is visible and a
   passcode wouldn't protect it.
3. **OpenStreetMap list.** Fast and almost free, but no filtering by Google score.

## What Google allows (checked 2026-12-26)
- Showing results without a map is allowed. Using them with a non-Google map isn't.
- Place IDs can be stored indefinitely and coordinates for 30 days. Names, scores,
  hours and other details have no storage allowance, so they stay in page memory
  and are never saved to a database, file, log or browser storage.
- "Google Maps" attribution must appear with results. Photos must credit their author.
- The site needs a short terms/privacy note linking to Google's terms and privacy policy.
- There is no wifi field, so **there is no wifi filter**.
- A search returns at most 60 shops: 3 pages of 20.

## The experience

### 0. Passcode
One shared passcode, remembered on that device for 30 days (my call).

### 1. Pick where
Choose one or more cities, "Near me" (within 5 miles, my call), or "All cities".

- **You named:** Flower Mound, Lewisville, Carrollton, The Colony, Frisco, Plano,
  Addison, Allen, McKinney, Richardson.
- **I added for your "etc":** Coppell, Farmers Branch, Little Elm.

Choosing several cities is my call: these suburbs border each other, so friends will
often be deciding between two or three. "All cities" shows progress and adds shops as
each city arrives. "Near me" only shows shops in the listed cities. If location is
refused, or nothing listed is nearby, it says so and points to the city list.

### 2. Filter

    +--------------------------------+
    | Plano + Frisco         change  |
    | 23 shops match                 |
    | [Open now] [4.5+] [Patio] [+]  |
    |                                |
    | Sample Shop A      4.7 (812)   |
    | $$ | open until 6 | patio    x |
    | Sample Shop B      4.6 (240)   |
    | $  | open until 4 | patio ?  x |
    |                                |
    | Google Maps                    |
    | [ Lock in 23 shops ]           |
    +--------------------------------+

| Filter | Choices |
|---|---|
| Rating | All (4.0+), 4.3+, 4.5+, Top rated (4.7+) |
| Reviews | Any, 50+, 200+, 500+ |
| Price | $ to $$$$, several allowed |
| Open | Any, open now, open for at least another hour |
| Distance | 1, 3, 5 or 10 miles; only after sharing location |
| Chains | No chains (on from the start), show all |
| Good to have | Outdoor seating, dogs, groups, parking, restroom, live music, breakfast, dine-in |

- Filters combine with AND; several prices combine with OR.
- Changing filters never makes another Google request.
- **Unknown details:** a shop Google marks "no" is hidden. A shop with no answer
  stays and shows "?". A "Confirmed only" switch hides those too.
- **Only shops rated 4.0 and up are listed.** Lower and unrated shops never leave the server.
  Shops at 4.7 and up carry a "Top rated" label. Ratings are always live, because Google
  doesn't allow saving them.
- **No chains** hides only names on a built-in list, because Google doesn't label chains.
  Local shops with several locations, such as Lemma and Pax & Beneficia, stay.
- Permanently or temporarily closed shops never appear.
- The x removes a shop for this session; "Restore" brings it back.
- Sort by rating (default), review count or distance. Order never affects odds.
- With no matches, the page offers to remove the most restrictive filter.

### 3. Lock in and spin

    +--------------------------------+
    | Edit shortlist            Skip |
    | 23 shops,                      |
    | equal odds                     |
    |\   Name  /-.                   |
    | \      /  Name \               |
    |( )-------- Name |  <           |
    | /      \  Name /               |
    |/   Name  \-'                   |
    | [            Spin            ] |
    | 12 of 23 on this wheel,        |
    | dealt at random                |
    +--------------------------------+

- At least 2 shops are needed. With 1, the site offers it directly.
- Every locked-in shop has the same chance. If there are more than 12, 12 are dealt onto
  the wheel at random before the spin, using the browser's secure random generator. The
  tap then picks one of those at random, and the animation lands on it.
- The wheel is a giant dial running off the left edge, so its names are large. Each slice
  shows the shop and its city, or its street when two same-named shops share a city.
  Names over 25 characters are shortened. Full names and addresses are listed below.
- The pointer is on the right, so the winning name stops level and readable.
- A spin takes about 4 seconds and can be skipped (my call).
- With reduced motion on, the winner fades in without spinning.

### 4. Result
Name, rating, reviews, price, today's hours, address and one photo, then:
- **Get directions**: opens Google Maps.
- **Spin again**: same shortlist.
- **Not this one**: removes the winner and spins again.

The browser's Back button moves one screen at a time (a result goes back to the shortlist)
and keeps loaded shops, so it never costs another search.

## Look and feel (your colors, my direction)
**Clean and modern, with a giant dial** (chosen from three mockups): flat color, tall
narrow headlines (Barlow Condensed) with Barlow for details, generous space, and no
decoration around the wheel. The dial is the one showpiece.

| Color | Use |
|---|---|
| Cream `#F2E7CB` | Page background |
| Rust `#C54F2D` | Main buttons, wheel slices |
| Gold `#EEBF43` | Selected filters, winner highlight, wheel slices |
| Sage `#94B38A` | Open-now tags, wheel slices |
| Dark brown `#4A2A1A` | All text, focus rings, pointer, wheel slices, result screen background |

Dark brown carries the small text. Measured contrast:

| Pair | Ratio | Result |
|---|---|---|
| Dark brown on cream (either way round) | 10.42:1 | Good for all text |
| Dark brown on gold (either way round) | 7.43:1 | Good for all text |
| Dark brown on sage | 5.54:1 | Good for all text |
| White on rust | 4.63:1 | Good for all text |
| Cream on rust | 3.76:1 | Large text only (24px, or 19px bold) |
| Dark brown on rust | 2.76:1 | Never for text; put a cream edge between them |
| Gold or sage on cream | 1.40:1 / 1.88:1 | Never for text or as the only edge of a control |

Wheel slices rotate rust, gold, sage and dark brown with cream gaps, adjusted so no two
neighbors match. You see the wheel screen before the remaining screens follow.

Copy is short and friendly, for example "Lock in 23 shops" and "Not this one".

Accessibility target is WCAG 2.1 AA: full keyboard use, visible focus, winner
announced to screen readers, 44px touch targets, and no meaning by color alone.

## How it is made (my calls)
- Vite, React, TypeScript and Tailwind, hosted on Vercel with its server functions.
- Vitest for logic and Playwright for the main journey.

| Part | Job |
|---|---|
| Passcode check | Compares with a server-side secret; sets a signed, HTTP-only cookie; slows repeated guesses |
| Shop search | Accepts city IDs or a location, calls Google, returns a simplified shop list |
| Photo | Fetches the winner's photo without exposing the key |
| Cities | Search rectangles for each city |
| Filters | Pure function: shops + filters in, matches out |
| Draw | Pure functions: shortlist in, wheel out; wheel in, winner out |
| Screens | Cities, filter, spin, result |

**Search details:** Text Search (New) for "coffee shop", limited to a
rectangle, up to 3 pages. Results are deduplicated by place ID. Keep results typed as
coffee shop, roastery, stand or cafe; drop internet cafes and cafeterias. Also keep
restaurants and bakeries with "coffee" or "espresso" in their name. Rectangles
overlap city borders, so keep only shops whose Google address is in a chosen city.
Large cities such as Plano, Frisco and McKinney may exceed 60 results, so they are
split into smaller rectangles during tuning. If any rectangle still hits 60, the page
says the list may be incomplete.

**Location:** used only for the search and distances, never stored or logged.

**Sample mode:** with no Google key, the site uses made-up shops under a permanent
"Sample data" banner, so building isn't blocked by the key.

## Cost
Listed price for the fields we need: 1,000 free requests a month, then $40 per 1,000.

| Search | Most requests | Free searches a month |
|---|---|---|
| Smaller city (1 part) | 3 | about 330 |
| Medium city (2 parts): Allen, Carrollton, Flower Mound, Lewisville | 6 | about 165 |
| Large city (4 parts): Frisco, McKinney, Plano, Richardson | 12 | about 80 |
| All 13 cities | 87 | about 11 |

Checked live on 2026-12-27: about 600 shops across the 13 cities. Google pads results
with other places, so even small cities reach 60. Splitting Carrollton in two found 60
shops instead of 39.

- Photo requests are billed separately: 1,000 free a month, then $7 per 1,000 (checked
  2026-12-27). Only the winner's photo is fetched.
- Moving between screens reuses loaded shops; reloading the page searches again.
- "All cities" asks for confirmation first.
- Set a hard daily request quota in Google Cloud. I suggest 100 a day. That allows
  one full search plus several single-city ones. Hitting it every day for a month would
  cost about $80 in searches, so add a billing alert too.

## When things go wrong
| Situation | What people see |
|---|---|
| Google fails | "Couldn't load shops" with Try again |
| Some cities fail | Loaded shops, plus which cities are missing and Retry |
| Daily limit reached | "We've used today's searches. Try again tomorrow." |
| Photo missing | Result works without it |
| Passcode wrong | Clear message; input kept |

## How we know it works
- Tests for each filter, unknown values, hours that cross midnight, and Dallas time.
- Tests that every shop can win, odds are even over many draws, and the wheel always
  lands on the chosen winner.
- Tests that the key never reaches the browser and requests without a passcode fail.
- A phone-size browser test from city choice to result, including reduced motion.
- A live check of every city once your key is available.
- Accessibility and code reviews before it's called finished.

## What you will need to provide
1. A Google Cloud project with billing and Places API (New) enabled, and a key
   restricted to that API. Keys go into server settings, never into chat or code.
2. A GitHub repository, so the work is kept.
3. A Vercel account when you are ready to publish.

## Left to the builder
City rectangles, component structure, and animation technique,
within the direction above.
