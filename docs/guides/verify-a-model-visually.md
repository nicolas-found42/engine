# Review a model visually

End result: a set of deterministic screenshots you have actually looked at, plus fixes for what they show.

## What it assumes

- [mechanism check](learn.html#verification) and [visual baseline](learn.html#verification).
- [part registry](learn.html#part-registry-and-interaction) for cutaway and explode.

## Steps

1. Capture fixed views with frozen time:

```sh
node qa/capture.mjs v6 --out=qa/out/review/v6 --view=hero,front,closeup,cutaway,exploded
```

2. Look at every PNG. Check for floating parts, unconnected hoses, blank faces and mounts that miss the dyno pads. Separated parts in the exploded view and ghosted shells in cutaway are intentional.

3. Fix the geometry, then recapture the same views. Repeat until the defects are gone.

4. Rewrite the baselines only after the review:

```sh
node qa/visual.mjs --engine=v6 --update
```

## Complete result

```js
import { VIEWS, CRANK_ANGLE_DEG } from './qa/views.mjs';
if (!VIEWS.some((v) => v.id === 'hero')) throw new Error('hero view missing');
console.log(`${VIEWS.length} views at ${CRANK_ANGLE_DEG} degrees`);
```

[`window.__QA`](reference/qa-api.html#window-qa) freezes simulation time. [`setCrank()`](reference/qa-api.html#setcrank) and [`setCamera()`](reference/qa-api.html#setcamera) make the capture repeatable. Pixel comparison alone cannot judge whether a part looks right; use it after the visual pass.
