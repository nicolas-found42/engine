# Quick start · app

End result: a running engine in the Test Cell 07 browser app.

## Install and run

```sh
npm install
npm run dev
```

Open the URL Vite prints, usually `http://localhost:5173`.

[`npm run dev`](reference/package-scripts.html#npm-run-dev) starts the app. No engine is mounted on first visit; the engine menu is open.

## Mount an engine

Press `1`, or use the **ENGINES** menu and select the V8 card. The app builds the engine synchronously, then closes the menu.

The menu order comes from [`ENGINES`](reference/engine-registry.html#engines). Each card is described by an engine module's [`meta`](reference/engine-module.html#meta). Keyboard shortcuts cover all 13 cards: `1`–`9`, `0`, and `Shift+1`–`Shift+3`.

## Drive it

```sh
# In the running app
Space      # start or stop
C          # cutaway
E          # exploded view
A          # assemble
V          # walk mode
```

The RPM slider follows the engine's own limit. Each engine's redline lives in its [`meta`](reference/engine-module.html#meta); see [engine module](reference/engine-module.html#meta).

## Check your install

```sh
npm run build
npm run qa
```

[`npm run build`](reference/package-scripts.html#npm-run-build) writes the production bundle. [`npm run qa`](reference/package-scripts.html#npm-run-qa) runs mechanism, performance, visual and user-level checks. A green run means the source and the recorded baselines agree.

## Next

- [Learn](learn.html) explains what a [crank train](learn.html#crank-train) is and why [firing order](learn.html#firing-order) matters.
- [Reference](reference/index.html) lists every export.
