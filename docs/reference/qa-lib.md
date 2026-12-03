# QA library

Headless harness helpers in `qa/lib.mjs`. Learn: [verification](learn.html#verification).

## ROOT

```js
ROOT;
```

Absolute path to the repository root. Learn: [verification](learn.html#verification).

## OUT

```js
OUT;
```

Absolute path to `qa/out/`. Learn: [verification](learn.html#verification).

## BASELINES

```js
BASELINES;
```

Absolute path to `qa/baselines/`. Learn: [visual baseline](learn.html#verification).

## VIEWPORT

```js
export const VIEWPORT = { width: 1440, height: 900 };
```

Default browser viewport for captures. Learn: [visual baseline](learn.html#verification).

## chromePath()

```js
chromePath();
```

Returns the first installed Chrome or Chromium path, or throws. Learn: [verification](learn.html#verification).

## ensureDir()

```js
ensureDir(dir);
```

Creates a directory recursively and returns its path. Learn: [verification](learn.html#verification).

## launch()

```js
launch({ viewport: VIEWPORT, deviceScaleFactor: 1 });
```

Starts Vite on a free port and headless Chrome. Returns `{ open, close, page, baseUrl, issues, browser }`. Learn: [verification](learn.html#verification).

## report()

```js
report(title, rows);
```

Prints a padded check table. Learn: [verification](learn.html#verification).

## writeJson()

```js
writeJson(file, data);
```

Writes indented JSON and creates parent directories. Learn: [verification](learn.html#verification).
