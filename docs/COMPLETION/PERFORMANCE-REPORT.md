# Performance report

## Measured: production build (`npx ng build`, 2026-12-22)

| Measure | Baseline (2026-12-19) | Now | Budget |
| --- | --- | --- | --- |
| Initial JavaScript (raw) | 332.49 kB | **456.4 kB** (`main-*.js`) | warning at 500 kB, error at 1 MB |
| Initial JavaScript (gzip) | 91.68 kB | **135.6 kB** | none |
| Global CSS | n/a | 8.2 kB (2.9 kB gzip) | none |
| Prerendered routes | 54 | **825** | none |
| JavaScript files in the output | n/a | 770 lazy chunks | none |
| Size of `dist/TUC/browser` | n/a | 169 MB | none |

The initial bundle grew by about 124 kB raw (44 kB gzip). The new code added since the baseline includes sign-in, server sync and the HTTP interceptor, plus the curriculum's growth from 54 to 724 lessons. How much of the growth each part causes was not measured. The build stays under the warning budget.

The output directory is large because it holds 825 prerendered HTML pages and one lazy chunk per lesson. Visitors download only the chunks for the pages they open.

## What keeps the app fast

- **Lazy routes.** There are 12 `loadComponent`/`loadChildren` entries in `app.routes.ts`. Lesson content is split into one chunk per lesson, so opening a lesson fetches only that lesson.
- **Prerendering.** Every route is rendered to static HTML at build time, so the first paint does not wait for JavaScript. The app hydrates with event replay, and the HTTP transfer cache is turned off.
- **Zoneless change detection** with signals, and OnPush as the default.
- **Interactive diagrams** are SVG drawn from data, with no diagram library.
- **API:** catalog responses can be cached for 5 minutes (`public, max-age=300`). Every lookup in the learning data uses a compound index that starts with `userId`.

## Not measured

- **No Lighthouse score, no LCP, CLS or INP numbers, and no real-user measurements were taken.** The numbers above are bundle sizes only.
- No load test of the API. Its throughput is unknown.
- Hashing a password with scrypt at the default N=131072 takes about 128 MB of memory and a noticeable amount of CPU per sign-in. Size the server for that, or lower `SCRYPT_N`, which must stay at 16384 or more.

## Recommendations

1. Run Lighthouse on the deployed Vercel URL for the dashboard and for one lesson page, and record the results here.
2. If the initial bundle approaches 500 kB, run `ng build --stats-json` and an analyser to find what to load lazily.
