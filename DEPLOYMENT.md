# Static hosting

V3.1 runs from static files. The public entry opens in Explore. Edit is a client-side mode with browser-local drafts and revisions. Shared links open a repository snapshot in a separate browser storage namespace. Export project JSON to transfer a working draft to another browser or device.

Publication, a Git push, and plan activation require separate owner authorization. Review the proposed public asset bundle with Jasim Khan before publishing. It includes the owner name, the stated district, the historical layouts, site and facility dimensions, operational annotations, and concept budget assumptions. Exclude private draft JSON, survey records and test captures from the published directory. The build requires no API keys, backend or paid assets.

## Local production check

Use Node.js 22.12+ on Node 22, or Node 24 LTS. Install, test, build and serve the actual output.

```sh
npm ci
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

With the preview running, run `NIYYAH_TEST_URL=http://127.0.0.1:4173 npm run test:browser` and `NIYYAH_TEST_URL=http://127.0.0.1:4173 npm run test:production`. The app uses one HTML page with query-string links and assets relative to the configured deployment base. Verify refresh, imports and downloads on the chosen HTTPS origin.

## Vercel

Use the **Vite** framework preset, **npm ci** for install, **npm run build** for build, and **dist** for output. In the standalone app repo, the root directory is the repo root. If using the parent Niyyah_Farm repo, the root is `interactive-3d-model` and the host must check out the submodule at its approved commit. Use Node.js **22.x** or **24.x**. [Vite configuration](https://vercel.com/docs/frameworks/frontend/vite) · [Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)

Vercel Hobby is limited to non-commercial personal use. Vercel requires Pro or Enterprise for commercial use. [Vercel Fair Use Guidelines](https://vercel.com/docs/limits/fair-use-guidelines)

## Other static hosts

Netlify documents that its Free plan permits commercial projects. Check the current credit and bandwidth limits before choosing it. Use the app as the base directory, `npm run build` as the build command, and `dist` as the publish directory. [Netlify commercial-use FAQ](https://www.netlify.com/platform/) · [Netlify plan limits](https://www.netlify.com/pricing/)

Cloudflare Pages supports React (Vite) with `npm run build` and `dist`. Use the same app root and review the account terms and usage limits before publishing. [Cloudflare Pages build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/)
