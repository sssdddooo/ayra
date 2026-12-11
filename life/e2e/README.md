# AYRA Quality Engine

Run from the `life` directory on Linux or macOS with Node.js 24, npm and Python 3 installed.

```sh
npm ci
npm run lint
npm test
npx playwright install chromium webkit
PAGES_BASE_PATH=/ayra/life-app npm run build
mkdir -p /tmp/ayra-quality-site/ayra/life-app
cp -a out/. /tmp/ayra-quality-site/ayra/life-app/
npm run test:e2e
```

On supported Linux hosts use `npx playwright install --with-deps chromium webkit` if browser system dependencies are missing. Rebuild and refresh the isolated export after code changes. Use a fresh temporary directory or remove stale files from the dedicated export before copying. Port 4173 must be free (or serving this exact export). HTML report: `npx playwright show-report`. Run one profile with `npm run test:e2e -- --project=mobile-webkit`.

CI runs on pull requests to main, pushes to main and infra/quality-engine, and manual dispatch. The isolated build does not publish Pages. WebKit profiles emulate viewport and touch behavior, not a physical iPhone. Screenshots are diagnostic, not visual regression assertions. Chart tooltip interactions and full transfer accounting coverage remain follow-up work.
