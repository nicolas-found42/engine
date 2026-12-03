# Deploy to GitHub Pages

End result: every commit on `main` becomes a live site at `https://nicolas-found42.github.io/engine/`.

## What it assumes

- [deployment](learn.html#deployment).

## Steps

1. Keep the workflow at `.github/workflows/deploy.yml`. It triggers on `push` to `main` and on manual dispatch.
2. Build with the project base path. Vite must emit `/engine/assets/...`, not `/assets/...`.

```sh
npm run docs:check
npm run build -- --base=/engine/
```

3. Enable Pages with GitHub Actions as the source once, in repository settings. The workflow uploads `dist/` and deploys it.

## Complete result

```sh
git status -sb
gh run list --limit 1
```

A clean working tree and a successful `Deploy to GitHub Pages` run are the result. The site serves both the app and these docs from one origin; the app links to `docs/`.

The hand-written [`deploy.yml`](reference/package-scripts.html#deploy-yml) entry lists the steps and permissions.
