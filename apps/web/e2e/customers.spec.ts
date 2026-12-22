import { randomInt } from "node:crypto";
import { expect, type Page, test } from "./fixtures";
import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { as, capture, count, SINAI, sql, tokenOf, unique, writeError } from "./staff";
import { api, expectAccessible } from "./support";

// FE-4: customers on the local stack only. Every rule is the database's (create_customer, find_customer_duplicates,
// add_customer_contact_method, add_customer_note, record_customer_consent and the notes' RLS); the test checks what the
// database holds after each write.
const W = en.Crm.write;

/** The previous page of a route stays mounted but hidden; only the shown one counts. */
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).filter({ visible: true });
const section = (page: Page, id: string) => page.locator(`section[aria-labelledby="${id}"]`).filter({ visible: true });
const customerPage = (id: string, locale = "en") => `/${locale}/app/customers/${id}`;
const phone = () => `+2010${randomInt(10_000_000, 99_999_999)}`;
const customersNamed = (name: string) => count(`select count(*) from public.customers where full_name = '${name}'`);
const notesOf = (id: string, text: string) => count(`select count(*) from public.customer_notes where customer_id = '${id}' and note_text = '${text}'`);
const consentsOf = (id: string) => count(`select count(*) from public.customer_consents where customer_id = '${id}'`);
const contactsOf = (id: string, value: string) => count(`select count(*) from public.customer_contact_methods where customer_id = '${id}' and value = '${value}'`);
const idOf = (page: Page) => page.url().split("/").pop()!.split("?")[0];

async function addNote(page: Page, text: string, confidential = false) {
  await page.locator("#noteText").filter({ visible: true }).fill(text);
  if (confidential) await page.locator("#isConfidential").filter({ visible: true }).check();
  await button(page, W.addNote).click();
}

test("a seller sees who already holds a phone, creates a separate customer only on purpose, and records their details", async ({ page, browser, request }) => {
  // One journey of two sessions, eight writes and five accessibility scans: past 30 s when it runs first, on a cold server.
  test.setTimeout(90_000);
  await as(page, "seller");
  const seller = api(request, await tokenOf(page.context()));
  const shared = phone();
  const first = unique("Mona Adel");
  const existing = await seller.rpc("create_customer", { p_customer_type_code: "person", p_full_name: first, p_primary_phone: shared, p_branch_id: SINAI.branch });
  expect(existing.status()).toBe(200);

  await page.goto("/en/app/customers");
  await page.getByRole("link", { name: en.Crm.newCustomer }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/en\/app\/customers\/new$/);
  await expect(page.locator("#fullName")).toBeVisible();
  await expectAccessible(page);

  // The same phone under another name: the form names the customer already holding it and writes nothing.
  const name = unique("Mona Adel Ibrahim");
  await page.locator("#fullName").fill(name);
  await page.locator("#primaryPhone").fill(shared);
  await button(page, W.createCustomer).click();
  const duplicates = page.getByTestId("duplicates");
  await expect(duplicates.getByRole("link", { name: first })).toBeVisible();
  await expect(duplicates.getByText(W.signal.phone)).toBeVisible();
  await expect(writeError(page)).toHaveAttribute("data-error", "duplicate");
  await expect(page.locator("#fullName")).toHaveValue(name);
  await expectAccessible(page);
  expect(customersNamed(name)).toBe(0);

  // Only "create anyway" writes it, and the database records the duplicate phone as approved.
  await page.locator("#allowDuplicate").check();
  await button(page, W.createCustomer).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  const id = idOf(page);
  expect(sql(`select duplicate_phone_approved from public.customers where id = '${id}'`)).toBe("t");
  expect(customersNamed(name)).toBe(1);

  // A contact method, a confidential note and a consent decision, each read back from the page.
  const mail = `${randomInt(1e9)}@example.test`;
  await page.locator("#contactType").filter({ visible: true }).selectOption("email");
  await page.locator("#contactValue").filter({ visible: true }).fill(mail);
  await button(page, W.addContact).click();
  await expect(section(page, "contacts").getByText(mail)).toBeVisible();
  const secret = unique("Prefers calls after six");
  await addNote(page, secret, true);
  await expect(section(page, "notes").getByText(secret)).toBeVisible();
  const open = unique("Asked for Umrah dates");
  await addNote(page, open);
  await expect(section(page, "notes").getByText(open)).toBeVisible();
  await page.locator("#consentStatus").filter({ visible: true }).selectOption("granted");
  await page.locator("#consentChannel").filter({ visible: true }).selectOption("phone");
  await button(page, W.recordConsent).click();
  await expect(section(page, "consents").locator("[data-slot=badge]", { hasText: en.Crm.consentStatus.granted })).toBeVisible();
  await expectAccessible(page);
  expect(consentsOf(id)).toBe(1);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  // A department manager of the same company reads the customer, but not the seller's confidential note.
  const managerContext = await browser.newContext();
  const manager = await managerContext.newPage();
  await as(manager, "manager");
  await manager.goto(customerPage(id));
  await expect(section(manager, "notes").getByText(open)).toBeVisible();
  await expect(manager.getByText(secret)).toHaveCount(0);
  await managerContext.close();
  expect(notesOf(id, secret)).toBe(1);

  // The same customer in Arabic reads right to left, with its forms in Arabic.
  await page.goto(customerPage(id, "ar"));
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(button(page, ar.Crm.write.addNote)).toBeVisible();
  await expectAccessible(page);
});

test("a replayed customer, contact, note or consent writes once, and another company's replay writes nothing", async ({ page, browser }) => {
  await as(page, "seller");
  await page.goto("/en/app/customers/new");
  const name = unique("Tarek Nabil");
  await page.locator("#fullName").fill(name);
  await page.locator("#primaryPhone").fill(phone());
  const create = await capture(page, () => button(page, W.createCustomer).click());
  expect(customersNamed(name)).toBe(0);
  for (let i = 0; i < 2; i++) expect((await create(page.request)).status()).toBeLessThan(400);
  expect(customersNamed(name)).toBe(1);
  const id = sql(`select id from public.customers where full_name = '${name}'`);

  await page.goto(customerPage(id));
  const mail = `${randomInt(1e9)}@example.test`;
  await page.locator("#contactType").filter({ visible: true }).selectOption("email");
  await page.locator("#contactValue").filter({ visible: true }).fill(mail);
  const contact = await capture(page, () => button(page, W.addContact).click());
  for (let i = 0; i < 2; i++) expect((await contact(page.request)).status()).toBeLessThan(400);
  expect(contactsOf(id, mail)).toBe(1);

  await page.goto(customerPage(id));
  const text = unique("Wants a sea view");
  await page.locator("#noteText").filter({ visible: true }).fill(text);
  const note = await capture(page, () => button(page, W.addNote).click());
  for (let i = 0; i < 2; i++) expect((await note(page.request)).status()).toBeLessThan(400);
  expect(notesOf(id, text)).toBe(1);

  await page.goto(customerPage(id));
  await page.locator("#consentStatus").filter({ visible: true }).selectOption("denied");
  await page.locator("#consentChannel").filter({ visible: true }).selectOption("whatsapp");
  const consent = await capture(page, () => button(page, W.recordConsent).click());
  for (let i = 0; i < 2; i++) expect((await consent(page.request)).status()).toBeLessThan(400);
  expect(consentsOf(id)).toBe(1);

  // The seller's own note post, sent with the session of an employee of another company: the database refuses it.
  const otherContext = await browser.newContext();
  const other = await otherContext.newPage();
  await as(other, "other");
  await note(other.request);
  await consent(other.request);
  await otherContext.close();
  expect(notesOf(id, text)).toBe(1);
  expect(consentsOf(id)).toBe(1);
});

test("a customer form refuses what the database refuses and keeps what was typed", async ({ page }) => {
  await as(page, "seller");
  await page.goto("/en/app/customers/new");
  const name = unique("Salma Yousry");
  await page.locator("#fullName").fill(name);
  // The browser's own check removed: the database still refuses an unknown customer type.
  await page.locator("#customerType").evaluate((select: HTMLSelectElement) => {
    select.removeAttribute("required");
    select.add(new Option("robot", "robot"));
    select.value = "robot";
  });
  await button(page, W.createCustomer).click();
  await expect(writeError(page)).toHaveAttribute("data-error", "invalid");
  await expect(page.locator("#fullName")).toHaveValue(name);
  await expectAccessible(page);
  expect(customersNamed(name)).toBe(0);
});
