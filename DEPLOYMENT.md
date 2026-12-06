# Deployment

This project is at the owner review stage. Publication requires Jasim Khan’s explicit approval.

## Local production check

Run `npm ci`, `npm test` and `npm run build`. Serve `dist/` with `npm run preview` and test the resulting URL. The build is static and uses client-side revision storage.

## After explicit approval

1. Export the chosen approved revision and archive its approval metadata. Add its inner scene as a new file and register it in `src/data/design-registry.json` in a reviewed Git commit. Keep existing registered designs available in the deployment.
2. Rebuild and run the browser suite against the production preview. Review data portability, loading and camera controls on the intended phones and tablets.
3. Create or select the authorized GitHub repository and review the proposed remote and visibility. Commit and push approved source. Exclude local browser exports containing private changes unless approved for inclusion.
4. Check current Vercel commercial-use eligibility, terms and limits. If the free plan permits this project, use Vite, the build command `npm run build`, and output directory `dist`. If free commercial use is restricted, review a permitted static host with the owner.
5. Deploy with owner authorization. Verify the deployed URL on the intended devices and check that a clean browser opens the approved baseline.

The core application has no backend, secret credentials, paid asset dependency or browser-side API key. Browser-local revisions belong to the origin and device. Use project JSON to transfer drafts.

V3.0 is available for local owner review on http://127.0.0.1:5174/. Concept acceptance covers relative zoning. Publish after the owner separately authorizes deployment.
