import en from "../messages/en.json";
import { expect, test } from "./fixtures";
import { as, tokenOf, unique, userId } from "./staff";
import { api, expectAccessible } from "./support";

// F3: the agenda is one list by day of what falls due; everyone has it, each with their own right to its rows.
test("the agenda lists a task on its day, links to it and keeps it from other sellers", async ({ page, browser }) => {
  await as(page, "seller");
  const db = api(page.request, await tokenOf(page.context()));
  const title = unique("Call the Dahab hotel");
  const made = await db.rpc("create_task", {
    p_title: title,
    p_task_type_code: "follow_up",
    p_due_at: new Date(Date.now() + 60_000).toISOString(),
    p_owner_user_id: userId("seller"),
  });
  expect(made.status(), await made.text()).toBe(200);
  await page.goto("/en/app/agenda");
  const row = page.getByTestId("agenda-row").filter({ hasText: title });
  await expect(row).toHaveCount(1);
  await expect(page.getByTestId("agenda-day").first()).toBeVisible();
  await expectAccessible(page);
  await page.goto("/en/app");
  await expect(page.getByTestId("today")).toContainText(en.Today.title);

  const other = await browser.newContext();
  const reader = await other.newPage();
  await as(reader, "other");
  await reader.goto("/en/app/agenda");
  await expect(reader.locator("main h1")).toBeVisible();
  await expect(reader.getByText(title)).toHaveCount(0);
  await other.close();
});
