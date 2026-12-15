# ORVION web app (CRM staff interface: shell, workspace, customers, leads, tasks, marketing, settings)

Next.js App Router app for the ORVION CRM staff interface. Arabic is the default locale and renders right to left;
English renders left to right. ADR-0032 in `reports/architecture-decision-records.md` records the stack. The screen by
screen specification, the reuse map and the design system are in the Workbench's `FE-SPEC.md` for Batch 6 FE-4.

Everything here runs against the **local Supabase stack only**. No hosted project, key or deployment is wired. The app
writes business data only through the product's own RPCs (`src/app/actions/crm.ts`: create, move, convert and assign
leads, record interactions, create customers, add contact methods and notes, record consent, create, advance and hand
over tasks, create and move ad campaigns, record a lead's ad conversion, hand new leads out round-robin, merge a duplicate customer, claim a membership), each replay-safe; it never inserts, updates or deletes a table row directly.

## Run it locally

Use Node 20.9 or newer, PowerShell 7 and Docker.

**One click (Windows):** double-click `start-local.cmd` in this folder. It starts Docker if needed, starts the local
stack with the lockfile's Supabase CLI, installs the app's dependencies, writes `.env.local`, seeds the demo world only
when the demo accounts cannot sign in, and opens http://127.0.0.1:3000. It prints the demo password, which it keeps
outside the repository in `%LOCALAPPDATA%\ORVION\crm-demo-password.txt`. Close its window to stop the app. When
Windows reserves the stack's default ports (54320-54329; `netsh int ipv4 show excludedportrange protocol=tcp` lists the
reserved ranges), it runs the stack on 55320-55329 instead, through the CLI's `SUPABASE_*_PORT` variables.

**By hand,** starting in the repository root:

1. `npm ci`, then `npx supabase start`. This starts the local stack with the lockfile's CLI.
2. In this folder, run `npm ci`.
3. `npm run env:local` writes `.env.local`. It holds only the local API URL and the publishable key, read from
   `supabase status`. The file is gitignored.
4. `npm run seed:local` creates the demo world: three companies, "Nile Travel", "Delta Tours" and "Sinai Trips", their
   staff and their CRM records (customers, contacts, consent, credit, notes and leads), written
   through the product's own RPCs. It prints a password once; set `FE1_DEMO_PASSWORD` to choose your own.
5. `npm run dev`, then open http://localhost:3000.

### Demo accounts

Every account uses the one demo password. TOTP means the account enrols an authenticator app at its first sign-in and
is challenged at every later one.

| Account | Company | Role | What it shows |
| --- | --- | --- | --- |
| `owner@fe1.test` | Nile Travel | owner, TOTP | Every customer and lead, the credit ceiling and confidential notes, Finance and Organization |
| `employee@fe1.test` | Nile Travel | employee | Customers and the Sales department's leads; no credit ceiling, no confidential note |
| `other@fe1.test` | Delta Tours | employee | Only its own company; tenancy comes from row-level security |
| `seller@fe3.test` | Sinai Trips | employee | The everyday seller: leads, customers and tasks, with no routing or merging |
| `manager@fe3.test` | Sinai Trips | department manager | Hands new leads out round-robin and reassigns them with a reason |
| `newcomer@fe3.test` | Sinai Trips | employee | An invited membership not yet claimed |
| `leaver@fe4.test` | Sinai Trips | employee | A colleague whose open tasks can be handed over |
| `marketer@fe4.test` | Sinai Trips | CEO, TOTP | Ad campaigns and the offline conversions recorded on leads |
| `merger@fe4.test` | Sinai Trips | CEO, TOTP | Merges a duplicate customer into the record that stays |

A rerun of `seed:local` resets each password and removes every TOTP factor. Every account then starts again from
"not enrolled".

## Screens

- Every `/app` page sits in one shell: a collapsible side menu on tablets and desktops (on the right in Arabic), a
  bottom tab bar on phones, and a top bar with the company and user, a one-click Arabic/English switch, a light/dark
  toggle and sign-out. Menu entries follow the user's effective permissions; the database still enforces them.
- `/app`: the workspace: four figures (open leads, pipeline value, win rate, my sales this month in Cairo time) read
  from the `security_invoker` reporting views, so each role sees only what its row-level security allows, then the
  modules the signed-in role may open.
- `/app/customers`: search by name, phone or email; `/app/customers/new`; `/app/customers/[id]`: Customer 360
  (contacts, consent, notes, credit when the role may view it, leads, tasks and the timeline) with its write forms.
  For a holder of MERGE_CUSTOMER_IDENTITY (CEO and owner) it lists possible duplicates (same phone, email or WhatsApp)
  and a merge form: the record that stays, a reason and a ticked confirmation. The merged record is archived and its
  old link opens the record that kept its history.
- `/app/leads`: the lead inbox, filtered by status view and priority, 20 to a page. A holder of ASSIGN_LEAD sees the
  page's new, unassigned leads in a list to tick and hand out round-robin (each to the person in its branch and
  department assigned least recently); `/app/leads/new`
  (`?source=call` logs a phone call: ad or direct call source, caller's phone required);
  `/app/leads/[id]`: the lead, its interactions, moves, conversion, assignment
  and assignment history (a reassignment needs a reason), its tasks and its timeline.
- `/app/tasks`: My tasks, All open and Done, the open ones grouped by Cairo day (overdue, today, tomorrow, this week,
  later, no date), with start, complete, cancel and, for a holder of ASSIGN_TASK, hand-over. At most 100 rows; when
  there are more the page says so. The menu shows the user's own open tasks as a number. Lead and customer pages have
  a Tasks section with a form for a task linked to that record.
- `/app/marketing` (CEO and owner: VIEW_MARKETING_DASHBOARD, MANAGE_MARKETING_CAMPAIGN): ad campaigns (create with
  the platform's campaign id, run, pause, end, archive) and the conversions recorded on leads. A lead page shows a section
  to record a qualified call or lead as an offline conversion, with an optional campaign and value (only when the
  company has a currency). Nothing is sent to an ad platform: every conversion shows "Not sent".
- `/app/settings`: profile, language, appearance (light, dark or the device's choice, kept in this browser), two-step
  verification and signing out everywhere.

Search and filters are plain GET forms, so every view is a link that can be shared and works without JavaScript.

## Checks

- `npm run lint`, `npm run typecheck`, `npm test` (Vitest) and `npm run knip` check the code.
- `npm run build` builds it.
- `npx playwright install chromium`, then `npm run test:e2e`, runs the end-to-end tests. They need the local stack
  running; when the stack runs on 55320-55329, set the same `SUPABASE_*_PORT` variables `start-local.ps1` sets, or
  `supabase status` reports the default ports and the seed cannot reach the stack. They cover sign-in, the TOTP enrol and challenge flow, roles and tenancy, the CRM read journeys, the CRM writes, tasks, marketing, lead routing and the customer merge, and hostile
  input, forged cookies, a revoked session and a foreign-origin server action, in both locales, at 390 px and on
  desktop, with axe WCAG 2.2 A/AA.
  - Playwright's global setup seeds its own accounts with a fresh random password on every run.
  - Each Playwright project gets its own accounts, so the projects never share an MFA state.
  - Specs import `test` and `expect` from `e2e/fixtures.ts`, whose `page.goto` also waits until React has revealed
    every streamed segment; without it a locator can briefly match a hidden copy and a hidden original.
  - The tests run in their own companies (slugs `fe2-*`, emails `@e2e.test`), never in the demo world's, so what you
    type into the demo by hand cannot change what a test counts.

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
