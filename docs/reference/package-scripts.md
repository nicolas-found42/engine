# Package scripts

Commands defined in `package.json`, plus the deployment workflow. Learn: [verification](learn.html#verification).

## npm run dev

```sh
npm run dev
```

Starts Vite for local development. Learn: [test cell](learn.html#the-test-cell-and-the-problem).

## npm run build

```sh
npm run build
```

Writes the production bundle to `dist/`. Learn: [deployment](learn.html#deployment).

## npm run preview

```sh
npm run preview
```

Serves the production bundle locally. Learn: [deployment](learn.html#deployment).

## npm run qa:mechanism

```sh
npm run qa:mechanism
```

Measures rods, cams, firing, crank speed, explode and cutaway from the live scene. Learn: [verification](learn.html#verification).

## npm run qa:perf

```sh
npm run qa:perf
```

Measures draw calls, triangles, render time and leaks. Learn: [verification](learn.html#verification).

## npm run qa:visual

```sh
npm run qa:visual
```

Compares ten fixed views per engine with recorded baselines. Learn: [visual baseline](learn.html#verification).

## npm run qa:visual:update

```sh
npm run qa:visual:update
```

Rewrites the visual baselines. Review the renders first. Learn: [visual baseline](learn.html#verification).

## npm run qa:dogfood

```sh
npm run qa:dogfood
```

Drives the real UI through every control and layout. Learn: [verification](learn.html#verification).

## npm run qa

```sh
npm run qa
```

Runs mechanism, perf, visual and dogfood in order. Learn: [verification](learn.html#verification).

## npm run docs:build

```sh
npm run docs:build
```

Regenerates the static docs pages and `docs/urls.txt` from the Markdown sources. Learn: [verification](learn.html#verification).

## npm run docs:check

```sh
npm run docs:check
```

Runs the examples, coverage, cross-link, link and redirect checks. Learn: [verification](learn.html#verification).

## deploy.yml

```yaml
on:
  push:
    branches: [main]
```

Builds Vite with `/<repo>/` as the base path and publishes `dist/` to GitHub Pages. Learn: [deployment](learn.html#deployment).
