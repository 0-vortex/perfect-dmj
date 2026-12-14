# Perfect DMJ

The quickest reliable way to land Returnal's DMJ (dash → melee → jump) on PS5, by macro or by hand: routes ranked by your time and money, a frame-timing model, a lab log for finding the window, and a controller trainer.

## Develop

```bash
npm install
npm run dev
```

`npm run build` prerenders the static site into `dist/client/`.

## Deploy

Pushes to `main` run semantic release (`.github/workflows/release.yml`). A new release calls `deploy.yml`, which builds and publishes `dist/client` to the `gh-pages` branch.

Until a custom domain is set, the build uses `BASE_PATH=/perfect-dmj/` so the site works at `https://0-vortex.github.io/perfect-dmj/`. For a custom domain, add `cname:` to the deploy step and remove `BASE_PATH`.

## Tools

`tools/chiaki-dmj/` holds the Mac helper that fires the DMJ from one controller button through chiaki-ng (PS Remote Play). See its README.

Everything a visitor records (statuses, steps, lab batches, trainer settings) stays in their browser under the `perfect-dmj-v1` localStorage key.
