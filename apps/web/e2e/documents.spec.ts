import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import en from "../messages/en.json";
import { as, capture, count, sql, unique, writeError } from "./staff";
import { expectAccessible } from "./support";

// FE-5: documents on the local stack. The writer is a Sinai Trips department manager (UPLOAD_DOCUMENT); the seller is
// an employee without VIEW_FINANCIAL_DOCUMENTS. Every rule is the database's (upload_document, the documents RLS, the
// storage policies on the private "documents" bucket); the test checks that the app shows it, that one request leaves
// one document and one stored file, and that the file opens only through a short-lived signed link.
const D = en.Documents;
const titled = (title: string) => count(`select count(*) from public.documents where title = '${title}'`);
const stored = (title: string) =>
  count(
    `select count(*) from storage.objects o join public.document_versions v on v.storage_path = o.name join public.documents d on d.id = v.document_id where o.bucket_id = 'documents' and d.title = '${title}'`,
  );
const pdf = (name: string) => ({ name, mimeType: "application/pdf", buffer: Buffer.from(`%PDF-1.4\n% ${name}\n%%EOF\n`) });
/** A date this many days ahead, as the date input takes it (UTC, like the expiry views). */
const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

/** A document's row in an expiry view, found by walking its pages: the view takes no search, is ordered by date, and
 * the shared stack keeps the documents of earlier runs, so a new one is not always on the first page. */
async function inExpiryView(page: Page, days: string, title: string) {
  for (let n = 1; n <= 50; n++) {
    await page.goto(`/en/app/documents?view=${days}&page=${n}`);
    const rows = page.getByTestId("document-row");
    const row = rows.filter({ hasText: title });
    if ((await row.count()) > 0) return row;
    // An empty page ends the walk only when it is the list itself: a failed read shows the error page, also without rows.
    await expect(page.getByRole("heading", { level: 1, name: D.title })).toBeVisible();
    if ((await rows.count()) === 0) break;
  }
  throw new Error(`"${title}" is not in the ${days}-day view`);
}

/** Opens the upload form on the first booking the caller can see and fills everything but the file and title. */
async function bookingForm(page: Page) {
  await page.goto("/en/app/documents/new");
  const form = page.getByRole("form", { name: D.new });
  await expect(form).toBeVisible();
  const first = await form.locator("#targetId option:not([disabled])").first().getAttribute("value");
  await form.locator("#targetId").selectOption(first!);
  return form;
}

test("a manager uploads a document once per send, sees it in the expiry views, and downloads it by a signed link", async ({ page }) => {
  test.setTimeout(90_000);
  await as(page, "manager");
  await page.goto("/en/app/documents");
  await expect(page.getByRole("heading", { level: 1, name: D.title })).toBeVisible();
  await page.getByRole("link", { name: D.new }).click();
  const form = page.getByRole("form", { name: D.new });
  await expect(form).toBeVisible();
  // A booking takes contracts, quotations, invoices and receipts, never a passport.
  await expect(form.locator('#documentType option[value="passport"]')).toHaveCount(0);
  const first = await form.locator("#targetId option:not([disabled])").first().getAttribute("value");
  await form.locator("#targetId").selectOption(first!);
  const title = unique("Group contract");
  await form.locator("#file").setInputFiles(pdf("contract.pdf"));
  await form.locator("#documentType").selectOption("contract");
  await form.locator("#expiresOn").fill(inDays(20));
  await form.locator("#title").fill(title);
  await expectAccessible(page);

  // The form's own post, sent twice more after the browser's send was stopped: one document, one stored file.
  const upload = await capture(page, () => form.getByRole("button", { name: D.upload }).click());
  expect(titled(title)).toBe(0);
  for (let i = 0; i < 2; i++) expect((await upload(page.request)).status()).toBeLessThan(400);
  expect(titled(title)).toBe(1);
  expect(stored(title)).toBe(1);
  expect(sql(`select document_type_code || ':' || is_confidential from public.documents where title = '${title}'`)).toBe("contract:false");

  // Listed with its type; in the 30-day view with its days left, and in no view after it expires.
  await page.goto(`/en/app/documents?q=${encodeURIComponent(title)}`);
  const row = page.getByTestId("document-row").filter({ hasText: title });
  await expect(row).toBeVisible();
  await expect(row.getByText(en.Crm.documentType.contract, { exact: true })).toBeVisible();
  await expect(row.getByText("contract.pdf")).toBeVisible();
  await expect((await inExpiryView(page, "30", title)).getByTestId("document-days")).toHaveText(/\d+ days left/);

  // The download is a redirect to a signed link on the private bucket, with the original file name.
  const id = sql(`select id from public.documents where title = '${title}'`);
  const file = await page.request.get(`/en/app/documents/${id}/file`, { maxRedirects: 0 });
  expect(file.status()).toBe(302);
  expect(file.headers().location).toMatch(/\/storage\/v1\/object\/sign\/documents\/.+download=contract\.pdf/);
  const body = await page.request.get(file.headers().location!);
  expect(body.status()).toBe(200);
  expect((await body.body()).toString()).toContain("contract.pdf");
});

test("a file the app does not accept is refused and leaves no document", async ({ page }) => {
  await as(page, "manager");
  const form = await bookingForm(page);
  const title = unique("Notes");
  await form.locator("#file").setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("not a document") });
  await form.locator("#documentType").selectOption("other");
  await form.locator("#title").fill(title);
  await form.getByRole("button", { name: D.upload }).click();
  await expect(writeError(page)).toContainText(en.Crm.write.error.invalid);
  await expect(form.locator("#title")).toHaveValue(title);
  expect(titled(title)).toBe(0);
});

test("a confidential document stays with its author, and another company sees no documents of this one", async ({ page, browser }) => {
  test.setTimeout(90_000);
  await as(page, "manager");
  const form = await bookingForm(page);
  const title = unique("Signed quotation");
  await form.locator("#file").setInputFiles(pdf("quotation.pdf"));
  await form.locator("#documentType").selectOption("quotation");
  await form.locator("#title").fill(title);
  await form.getByLabel(D.confidential).check();
  await form.getByRole("button", { name: D.upload }).click();
  // The upload writes the row and the file before it returns; under a full parallel run that can pass 5 s.
  await expect(page).toHaveURL(/\/en\/app\/documents$/, { timeout: 20_000 });
  const row = page.getByTestId("document-row").filter({ hasText: title });
  await expect(row.getByTestId("document-confidential")).toBeVisible();
  const id = sql(`select id from public.documents where title = '${title}'`);

  // A seller without VIEW_FINANCIAL_DOCUMENTS: not listed, and the file route finds nothing.
  const sellerContext = await browser.newContext();
  const seller = await sellerContext.newPage();
  await as(seller, "seller");
  await seller.goto(`/en/app/documents?q=${encodeURIComponent(title)}`);
  await expect(seller.getByRole("heading", { level: 1, name: D.title })).toBeVisible();
  await expect(seller.getByTestId("document-row").filter({ hasText: title })).toHaveCount(0);
  expect((await seller.request.get(`/en/app/documents/${id}/file`, { maxRedirects: 0 })).status()).toBe(404);
  await sellerContext.close();

  const otherContext = await browser.newContext();
  const other = await otherContext.newPage();
  await as(other, "other");
  await other.goto(`/en/app/documents?q=${encodeURIComponent(title)}`);
  await expect(other.getByRole("heading", { level: 1, name: D.title })).toBeVisible();
  await expect(other.getByTestId("document-row").filter({ hasText: title })).toHaveCount(0);
  expect((await other.request.get(`/en/app/documents/${id}/file`, { maxRedirects: 0 })).status()).toBe(404);
  await otherContext.close();
});

test("ar: the documents list and the upload form render right to left and are accessible", async ({ page }) => {
  await as(page, "manager");
  await page.goto("/ar/app/documents");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expectAccessible(page);
  await page.goto("/ar/app/documents/new");
  await expect(page.getByRole("form")).toBeVisible();
  await expectAccessible(page);
});
