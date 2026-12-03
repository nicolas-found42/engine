# Run the QA suite

End result: a green run of all four checks, with no console errors.

## What it assumes

- [verification](learn.html#verification) and [simulation clock](learn.html#simulation-clock).

## Steps

1. Run everything:

```sh
npm run qa
```

2. Run one suite when you need detail:

```sh
npm run qa:mechanism
npm run qa:perf
npm run qa:visual
npm run qa:dogfood
```

3. Read the report files in `qa/out/`. `dogfood/report.md` lists every user-level check; `visual/results.json` records pixel differences.

## Complete result

```js
import { launch, report } from './qa/lib.mjs';
const { open, close, page, issues } = await launch();
await open('v10');
const ids = await page.evaluate(() => window.__QA.engines);
report('Registered engines', ids.map((id) => [id, 'loaded', true]));
if (issues.pageerrors.length) throw new Error(issues.pageerrors[0]);
await close();
```

[`launch()`](reference/qa-lib.html#launch) uses a random Vite port and headless Chrome. [`report()`](reference/qa-lib.html#report) prints a table. Treat any `console.error` in `issues` as a failure even when the check count is green.
