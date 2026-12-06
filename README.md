# Seatle

Same votes. Different Parliament.

Seatle is a standalone number puzzle. You are shown election votes and the seats won under First Past the Post, then you build an alternative House using a proportional formula. It is not part of any other political site, and it does not share branding with one.

The first real puzzle is the 2024 UK general election. A national D'Hondt model treats the whole United Kingdom as one 650-seat constituency, with no electoral threshold. That is an illustration. Regional systems and thresholds would produce different numbers. A later puzzle uses pure Sainte-Laguë (divisors 1, 3, 5, 7…) on the same votes.

## Play locally

```bash
npm install
npm test
npm run dev
```

Open the URL Vite prints. `npm run build` writes a static site to `dist/`. `npm run preview` serves that build.

No account is required. Streaks, games played, best score and average score stay in the browser.

## Puzzles

1. Warm-up. 100 seats, four fictional parties, rounded votes.
2. Six lists. 100 seats, six fictional parties.
3. Rounded 2024. Real constituency wins. Votes rounded to the nearest 10,000. Lists under 50,000 votes are left out unless they won a seat.
4. Exact votes. The real 2024 totals. Every list is in the model.
5. Two formulas. D'Hondt is given. Predict Sainte-Laguë.
6. The full House. The complete 2024 candidate file, including every independent as a separate list.

Historical mode uses the same rules on the 2019 general election. System comparison asks for Sainte-Laguë in 2019 and 2024. The daily challenge picks one of the six practice puzzles from the UTC date, so every player gets the same puzzle on the same date.

## Scoring

Absolute error is the sum of absolute differences between your seats and the model. Moving one seat onto the wrong list counts as 2, because both lists are then wrong by one. Accuracy is `100 × (1 − error / (2 × seats))`. A miss scores the same whichever party you favoured. Five stars is exact. Four is 92 or better, then 80, 65 and 45.

## Data

Sources, both from the House of Commons Library:

- 2024: CBP-10009, `HoC-GE2024-results-by-candidate.csv` and `HoC-GE2024-results-by-constituency.csv`
- 2019: CBP-8749, `HoC-GE2019-results-by-candidate.csv`

`npm run data` (or `node scripts/build-data.mjs`) rebuilds `src/data/generated/elections.json` and fails if the checks do not pass. The checks cover:

- valid votes (28,809,340 in 2024; 32,014,110 in 2019)
- 650 constituencies and 650 First Past the Post seats
- candidate votes reconciling to list votes
- the 2024 constituency file, including its Green column, which pools three Green registrations the game keeps apart
- published party totals for the parties that won seats
- D'Hondt and Sainte-Laguë totals of exactly 650
- one list per independent candidate

Lists follow the Electoral Commission registration, not a nickname.

- Labour and Labour and Co-operative share registration PP53. Together: 9,708,716 votes and 411 seats. Separately: 8,859,253 and 849,463 votes.
- The Green Party (PP63), the Scottish Green Party (PP130) and the Green Party Northern Ireland (PP305) stay apart.
- Great Britain Conservatives are PP52. Northern Ireland Conservatives are PP51 (553 votes in 2024, 5,433 in 2019). Headline tables often add them. This model does not. Adding the 2024 Northern Ireland votes onto PP52 does not change the Conservative D'Hondt total of 160.
- Independent candidates are never pooled. Six won seats in 2024. Past party membership is ignored. Alex Easton stays an Independent.
- The Speaker is a separate list.

Quotients are compared as exact integer ratios. Percentages are only for display. If two quotients match, the list with more votes wins, then the name earlier in the alphabet. Neither election ties on the final seat.

The 2024 national D'Hondt result in this model is Labour 227, Conservative 160, Reform UK 96, Liberal Democrat 82, Green Party 43, SNP 17, Sinn Féin 4, Workers Party of Britain 4, Plaid Cymru 4, DUP 4, Alliance 2, UUP 2, Scottish Green Party 2, SDLP 2, TUV 1.

Developer diagnostics, including those answers, are on `/diagnostics`.

## Embed

The game is the whole interface at `/embed` (today's puzzle) or `/embed/full-2024`. It has no site header or footer. The parent page cannot read the game's state. The game posts messages the parent may listen for:

```js
window.addEventListener("message", (event) => {
  if (event.data?.source !== "seatle") return;
  if (event.data.type === "resize") {
    iframe.style.height = event.data.height + "px";
  }
  if (event.data.type === "result") {
    // { challengeId, accuracy, stars, absoluteError }
  }
});
```

```html
<iframe
  src="https://YOUR-SEATLE-URL/embed"
  title="Seatle"
  style="width:100%;max-width:520px;height:860px;border:0;border-radius:18px"
></iframe>
```

`frame-ancestors` is set from `seatle.config.json`. The default is `*`, so any site can embed the game. Replace that with the authorised origin, for example `["'self'", "https://example.com"]`, then run `npm run data` or `npm run build`. The header is written to `vercel.json`, `netlify.toml` and `public/_headers`. Browsers ignore `frame-ancestors` in a meta tag, so the host must send the header.

The embed route does not inherit the parent page's CSS or JavaScript.

## Deploy

The published game is at <https://samheyev1.github.io/seatle/>.

```html
<iframe
  src="https://samheyev1.github.io/seatle/embed"
  title="Seatle"
  style="width:100%;max-width:520px;height:860px;border:0;border-radius:18px"
></iframe>
```

GitHub Pages serves the site from the `/seatle/` path and does not send a frame-ancestors header, so other sites can embed it. `npm run build` produces `dist/` for any other static host. On Vercel or Netlify, the generated `vercel.json` and `netlify.toml` rewrite `/play/...` and `/embed/...` to `index.html` and set `frame-ancestors` from `seatle.config.json`. For a project site on GitHub Pages, build with `VITE_BASE=/seatle/`.

Local `npm run build` uses `/` as the base, which is what `npm run preview` expects.

## Tests

`npm test` rebuilds the data and checks the formulas, the 2019 and 2024 reconciliations, the practice answers, the score symmetry, the daily date and the seat layout.
