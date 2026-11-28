# ORVION web app (FE-0 shell)

Next.js App Router app for the ORVION CRM staff interface. Arabic is the default locale and renders right to left;
English renders left to right. ADR-0032 in `reports/architecture-decision-records.md` records the stack.

Run from this folder, with Node 20.9 or newer:

- `npm ci` installs the exact versions in `package-lock.json`.
- `npm run lint`, `npm run typecheck` and `npm run build` check the code.
- `npx playwright install chromium`, then `npm run test:e2e`, runs both locales at 390 px and desktop with axe WCAG A/AA.

No Supabase key, login or hosting is wired in this shell; those arrive through their own Change Requests.
