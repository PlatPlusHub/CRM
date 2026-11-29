# ORVION web app (FE-2: customer search, Customer 360 and the lead inbox)

Next.js App Router app for the ORVION CRM staff interface. Arabic is the default locale and renders right to left;
English renders left to right. ADR-0032 in `reports/architecture-decision-records.md` records the stack.

Everything here runs against the **local Supabase stack only**. No hosted project, key or deployment is wired, and the
app only reads: no screen writes business data.

## Run it locally

Use Node 20.9 or newer and Docker. Start in the repository root:

1. `npm ci`, then `node_modules/.bin/supabase start`. This starts the local stack with the lockfile's CLI.
2. In this folder, run `npm ci`.
3. `npm run env:local` writes `.env.local`. It holds only the local API URL and the publishable key, read from
   `supabase status`. The file is gitignored.
4. `npm run seed:local` creates the demo world: two companies, "Nile Travel" and "Delta Tours", their staff and their
   CRM records (customers, contacts, consent, credit, notes and leads), written once through the product's own RPCs.
   It prints a password once; set `FE1_DEMO_PASSWORD` to choose your own.
5. `npm run dev`, then open http://localhost:3000.

### Demo accounts

| Account | Company | Role | What it shows |
| --- | --- | --- | --- |
| `owner@fe1.test` | Nile Travel | owner | Must enrol TOTP on first sign-in; then sees every customer and lead, the credit ceiling and confidential notes |
| `employee@fe1.test` | Nile Travel | employee | Customers and the Sales department's leads, with no TOTP step; no credit ceiling, no confidential note |
| `other@fe1.test` | Delta Tours | employee | Only its own company; tenancy comes from row-level security |

A rerun of `seed:local` resets each password and removes every TOTP factor. Every account then starts again from
"not enrolled".

## Screens

- `/app`: the workspace, with the modules the signed-in role may open.
- `/app/customers`: search by name, phone or email; `/app/customers/[id]`: Customer 360 (contacts, consent, notes,
  credit when the role may view it, leads and the timeline).
- `/app/leads`: the lead inbox, filtered by status view and priority, 20 to a page; `/app/leads/[id]`: the lead, its
  interactions and its timeline.

Search and filters are plain GET forms, so every view is a link that can be shared and works without JavaScript.

## Checks

- `npm run lint`, `npm run typecheck`, `npm test` (Vitest) and `npm run knip` check the code.
- `npm run build` builds it.
- `npx playwright install chromium`, then `npm run test:e2e`, runs the end-to-end tests. They need the local stack
  running. They cover sign-in, the TOTP enrol and challenge flow, roles and tenancy, the CRM read journeys, and hostile
  input, forged cookies, a revoked session and a foreign-origin server action, in both locales, at 390 px and on
  desktop, with axe WCAG 2.2 A/AA.
  - Playwright's global setup seeds its own accounts with a fresh random password on every run.
  - Each Playwright project gets its own accounts, so the projects never share an MFA state.

## Where the rules live

- **Authorization** lives in the database: row-level security, the role tables and the read functions. The UI only
  reflects it.
- **Server data access** is in `src/lib/dal.ts` and `src/lib/crm.ts`. They use only server-verified data:
  - the JWT claims from `getClaims()`, then `getUser()`, which asks the Auth server, so a revoked session is signed
    out before its token expires;
  - the TOTP factors from `mfa.listFactors()`, which asks the Auth server.

  They never trust the user object stored in the session cookie.
- **Input bounding** (search terms, record ids, page numbers, filters) is in `src/lib/crm-params.ts`, with its tests.
- **The 10 s timeout** on every Supabase call is in `src/lib/supabase/fetch.ts`, with its tests.
- **Which roles must use TOTP** is defined in `src/lib/mfa.ts`, and its unit tests are in `src/lib/mfa.test.ts`.
