import { defineConfig, devices } from "@playwright/test";

const port = 3100;

export default defineConfig({
  testDir: "./e2e",
  // Seeds the local stack (supabase start, then npm run env:local before the build).
  globalSetup: "./e2e/global-setup.ts",
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [["list"]],
  // Every test drives the production build against the real local stack (Postgres, auth, storage) with both projects
  // in parallel; under that load one page answers in 1 to 4 s (traces of the FE-5 gate), so a test of a dozen pages
  // and server-action posts passes 30 s with no step stuck. The budgets fit that load; no assertion changes.
  timeout: 60_000,
  expect: { timeout: 10_000 },
  // Three workers, not the default half of the cores: in the FE-6 S5 gate four workers beside the stack left the 16 GB
  // host with its commit near the limit, the whole stack (Kong, auth, PostgREST, pg_cron) went silent for 10-11 s three
  // times, and every test then in flight failed on the app's 10 s call timeout. A starved run proves nothing about the app.
  // Two on that host since the suite passed 300 tests: with three it held all eight cores at 95 to 100 % for the whole
  // half hour, and the stack's machine stood still for 22 s. The hosted runner has only this job to do and keeps three.
  workers: process.env.CI ? 3 : 2,
  use: { baseURL: `http://127.0.0.1:${port}`, trace: "retain-on-failure" },
  projects: [
    { name: "mobile-390", use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 } } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: `npm run start -- --port ${port} --hostname 127.0.0.1`,
    url: `http://127.0.0.1:${port}/ar`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
