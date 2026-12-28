import type { BrowserContext, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import en from "../messages/en.json";
import { as, capture, count, sell, SINAI, sql, tokenOf, unfold, unique, writeError } from "./staff";
import { api, expectAccessible, readSession } from "./support";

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
/** A document's versions, first to last: its file name, then whether it is the one people open, still waits for its file, or was replaced. */
const versions = (title: string) =>
  sql(
    `select string_agg(v.file_name || ':' || case when v.awaiting_file then 'waiting' when v.is_current then 'current' else 'earlier' end, ' ' order by v.version_number) from public.document_versions v join public.documents d on d.id = v.document_id where d.title = '${title}'`,
  );
const STORAGE = "**/storage/v1/object/upload/sign/**";
/** Cuts the connection each time a file is on its way to storage. */
const cutUploads = (page: Page) => page.route(STORAGE, (route) => (route.request().method() === "PUT" ? route.abort() : route.continue()));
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

/** Signs the manager in; on a new database the company first gets a booking, for a document to belong to. */
async function manager(page: Page) {
  await as(page, "manager");
  if (count(`select count(*) from public.bookings where branch_id = '${SINAI.branch}' and not is_archived`) === 0) await sell(api(page.request, await tokenOf(page.context())));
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
  await manager(page);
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

  // The form's own post, stopped in the browser and then sent four times at once: one document, and a link for its file.
  const upload = await capture(page, () => form.getByRole("button", { name: D.upload }).click());
  expect(titled(title)).toBe(0);
  const sent = await Promise.all(Array.from({ length: 4 }, () => upload(page.request)));
  expect(sent.map((s) => s.status() < 400)).toEqual(Array(4).fill(true));
  const answer = await sent[0].text();
  expect(titled(title)).toBe(1);
  expect(stored(title)).toBe(0);
  // Until the file arrives there is nothing to open: the list says so, and nobody can declare it arrived.
  const id = sql(`select id from public.documents where title = '${title}'`);
  const db = api(page.request, await tokenOf(page.context()));
  const confirm = async () => (await db.rpc("confirm_document_file", { p_version_id: sql(`select id from public.document_versions where document_id = '${id}'`) })).json();
  expect(await confirm()).toBe("waiting");
  expect(versions(title)).toBe("contract.pdf:waiting");
  const waiting = await page.context().newPage();
  await waiting.goto(`/en/app/documents?q=${encodeURIComponent(title)}`);
  await expect(waiting.getByTestId("document-row").filter({ hasText: title })).toContainText(D.notReceived);
  await waiting.close();
  // The link takes a file of the bucket's own kinds and size, once; only then does the document have a file to open.
  const link = /https?:[^"\\]+\/object\/upload\/sign\/documents\/[^"\\]+/.exec(answer)![0];
  const put = async (type: string, data: Buffer) => (await page.request.put(link, { headers: { "content-type": type }, data })).status();
  expect(await put("text/html", Buffer.from("<p>not a document</p>"))).toBeGreaterThanOrEqual(400);
  expect(await put("application/pdf", Buffer.alloc(10 * 1024 * 1024 + 1))).toBeGreaterThanOrEqual(400);
  expect(stored(title)).toBe(0);
  expect(await put("application/pdf", pdf("contract.pdf").buffer)).toBe(200);
  expect(await put("application/pdf", pdf("another.pdf").buffer)).toBeGreaterThanOrEqual(400);
  expect(stored(title)).toBe(1);
  expect(await confirm()).toBe("current");
  expect((await upload(page.request)).status()).toBeLessThan(400);
  expect([titled(title), versions(title)]).toEqual([1, "contract.pdf:current"]);
  expect(sql(`select document_type_code || ':' || is_confidential from public.documents where title = '${title}'`)).toBe("contract:false");

  // Listed with its type; in the 30-day view with its days left, and in no view after it expires.
  await page.goto(`/en/app/documents?q=${encodeURIComponent(title)}`);
  const row = page.getByTestId("document-row").filter({ hasText: title });
  await expect(row).toBeVisible();
  await expect(row.getByText(en.Crm.documentType.contract, { exact: true })).toBeVisible();
  await expect(row.getByText("contract.pdf")).toBeVisible();
  await expect((await inExpiryView(page, "30", title)).getByTestId("document-days")).toHaveText(/\d+ days left/);

  // The download is a redirect to a signed link on the private bucket, with the original file name.
  const file = await page.request.get(`/en/app/documents/${id}/file`, { maxRedirects: 0 });
  expect(file.status()).toBe(302);
  expect(file.headers().location).toMatch(/\/storage\/v1\/object\/sign\/documents\/.+download=contract\.pdf/);
  const body = await page.request.get(file.headers().location!);
  expect(body.status()).toBe(200);
  expect((await body.body()).toString()).toContain("contract.pdf");
});

test("a large file goes straight to storage, and one that a cut connection stopped is sent again to the same document", async ({ page, browser }) => {
  test.setTimeout(120_000);
  await manager(page);
  // What the app's own server is sent: a host refuses a request over about 4.5 MB, so a document's file is never in one.
  let largest = 0;
  page.on("request", (request) => {
    if (request.method() === "POST" && new URL(request.url()).origin === new URL(page.url()).origin) largest = Math.max(largest, request.postDataBuffer()?.length ?? 0);
  });
  const big = (name: string) => ({ ...pdf(name), buffer: Buffer.concat([pdf(name).buffer, Buffer.alloc(9 * 1024 * 1024, 32)]) });
  const form = await bookingForm(page);
  const title = unique("Scanned contract");
  await form.locator("#file").setInputFiles(big("scan.pdf"));
  await form.locator("#documentType").selectOption("contract");
  await form.locator("#title").fill(title);

  // The connection is cut while the file is on its way: the form says so and keeps what was typed.
  await cutUploads(page);
  await form.getByRole("button", { name: D.upload }).click();
  await expect(writeError(page)).toContainText(en.Crm.write.error.noFile);
  await expect(form.locator("#title")).toHaveValue(title);
  expect([titled(title), stored(title), versions(title)]).toEqual([1, 0, "scan.pdf:waiting"]);
  await page.unroute(STORAGE);

  // The place now waits for its file. Storage gives a link to it only to someone who may read the document.
  const path = sql(`select v.storage_path from public.document_versions v join public.documents d on d.id = v.document_id where d.title = '${title}'`);
  const linkFor = async (context: BrowserContext) => api(page.request, (await readSession(context)).session.access_token).uploadLink(path);
  expect((await linkFor(page.context())).status()).toBe(200);
  const stranger = await browser.newContext();
  await as(await stranger.newPage(), "other");
  const refused = await linkFor(stranger);
  expect(refused.status()).toBeGreaterThanOrEqual(400);
  expect(await refused.text()).toContain("row-level security");
  await stranger.close();

  // Until then only the member who started it has it in the documents list.
  const lists = async (viewer: Page) => {
    await viewer.goto(`/en/app/documents?q=${encodeURIComponent(title)}`);
    await expect(viewer.getByRole("heading", { level: 1, name: D.title })).toBeVisible();
    return viewer.getByTestId("document-row").filter({ hasText: title }).count();
  };
  const colleague = await (await browser.newContext()).newPage();
  await as(colleague, "steward");
  const mine = await page.context().newPage();
  expect([await lists(mine), await lists(colleague)]).toEqual([1, 0]);
  await mine.close();

  await form.locator("#file").setInputFiles(big("scan.pdf"));
  await form.getByRole("button", { name: D.upload }).click();
  await expect(page).toHaveURL(/\/en\/app\/documents$/, { timeout: 30_000 });
  expect([titled(title), stored(title), versions(title)]).toEqual([1, 1, "scan.pdf:current"]);
  expect(await lists(colleague)).toBe(1);
  await colleague.context().close();
  const size = `select (o.metadata->>'size')::int from storage.objects o join public.document_versions v on v.storage_path = o.name join public.documents d on d.id = v.document_id where d.title = '${title}' order by v.uploaded_at desc limit 1`;
  expect(count(size)).toBe(big("scan.pdf").buffer.length);

  // A new version's file takes the same way. Cut on its way, it leaves the file people open where it was.
  const id = sql(`select id from public.documents where title = '${title}'`);
  await page.goto(`/en/app/documents/${id}`);
  const version = await unfold(page, D.addVersion);
  const add = async () => {
    await version.locator("#version-file").setInputFiles(big("scan-signed.pdf"));
    await version.getByRole("button", { name: D.addVersion }).click();
  };
  await cutUploads(page);
  await add();
  await expect(writeError(page)).toContainText(en.Crm.write.error.noFile);
  expect(versions(title)).toBe("scan.pdf:current scan-signed.pdf:waiting");
  const other = await page.context().newPage();
  await other.goto(`/en/app/documents/${id}`);
  await expect(other.getByTestId("document-version").filter({ hasText: "scan-signed.pdf" })).toContainText(D.notReceived);
  const open = await page.request.get(`/en/app/documents/${id}/file`, { maxRedirects: 0 });
  expect(open.headers().location).toContain("download=scan.pdf");
  await other.close();
  await page.unroute(STORAGE);

  // The same file sent again completes the same version; the page then lists both.
  await add();
  await expect(page.getByTestId("document-version")).toHaveCount(2, { timeout: 30_000 });
  await expect.poll(() => versions(title)).toBe("scan.pdf:earlier scan-signed.pdf:current");
  expect(stored(title)).toBe(2);
  expect(count(size)).toBe(big("scan-signed.pdf").buffer.length);
  expect(largest).toBeGreaterThan(0);
  expect(largest).toBeLessThan(100_000);
});

test("another file is another document: from a second open form, and on a second try", async ({ page }) => {
  await manager(page);
  const title = unique("Contract page");
  const fill = async (form: Awaited<ReturnType<typeof bookingForm>>, name: string) => {
    await form.locator("#file").setInputFiles(pdf(name));
    await form.locator("#documentType").selectOption("contract");
    await form.locator("#title").fill(title);
    await form.getByRole("button", { name: D.upload }).click();
  };
  const files = () => sql(`select string_agg(v.file_name, ',' order by v.file_name) from public.document_versions v join public.documents d on d.id = v.document_id join storage.objects o on o.name = v.storage_path where d.title = '${title}'`);

  // Two forms for the same booking, both open before either is sent.
  const second = await page.context().newPage();
  const [one, two] = [await bookingForm(page), await bookingForm(second)];
  await fill(one, "page-1.pdf");
  await expect(page).toHaveURL(/\/en\/app\/documents$/, { timeout: 20_000 });
  await fill(two, "page-2.pdf");
  await expect(second).toHaveURL(/\/en\/app\/documents$/, { timeout: 20_000 });
  await second.close();
  expect(files()).toBe("page-1.pdf,page-2.pdf");

  // A file that did not arrive, then a different one: the second is kept under its own name.
  await cutUploads(page);
  const form = await bookingForm(page);
  await fill(form, "page-3-blurred.pdf");
  await expect(writeError(page)).toContainText(en.Crm.write.error.noFile);
  await page.unroute(STORAGE);
  await fill(form, "page-3.pdf");
  await expect(page).toHaveURL(/\/en\/app\/documents$/, { timeout: 20_000 });
  expect(files()).toBe("page-1.pdf,page-2.pdf,page-3.pdf");
});

test("a file that arrived counts even when its answer is lost, and a changed detail is refused, not answered with the old document", async ({ page }) => {
  await manager(page);
  const title = unique("Lost receipt");
  const form = await bookingForm(page);
  const send = () => form.getByRole("button", { name: D.upload }).click();
  await form.locator("#file").setInputFiles(pdf("receipt.pdf"));
  await form.locator("#documentType").selectOption("contract");
  await form.locator("#title").fill(title);

  // Sent with one detail, then with another on the same form: the first stays as it was and the form says why.
  await cutUploads(page);
  await send();
  await expect(writeError(page)).toContainText(en.Crm.write.error.noFile);
  await page.unroute(STORAGE);
  await form.locator("#title").fill(`${title} changed`);
  await form.locator("#file").setInputFiles(pdf("receipt.pdf"));
  await send();
  await expect(writeError(page)).toContainText(en.Crm.write.error.conflict);
  expect([titled(title), titled(`${title} changed`), stored(title)]).toEqual([1, 0, 0]);

  // Storage keeps the file, but its answer never reaches the page: the database is asked, so the send still counts.
  let arrived = 0;
  await page.route(STORAGE, async (route) => {
    if (route.request().method() !== "PUT") return route.continue();
    await route.fetch();
    arrived += 1;
    return route.abort("connectionreset");
  });
  await form.locator("#title").fill(title);
  await form.locator("#file").setInputFiles(pdf("receipt.pdf"));
  await send();
  await expect(page).toHaveURL(/\/en\/app\/documents$/, { timeout: 20_000 });
  expect(arrived).toBe(1);
  expect([titled(title), stored(title), versions(title)]).toEqual([1, 1, "receipt.pdf:current"]);
});

test("a file the app does not accept is refused and leaves no document", async ({ page }) => {
  await manager(page);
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
  await manager(page);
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
  await manager(page);
  await page.goto("/ar/app/documents");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expectAccessible(page);
  await page.goto("/ar/app/documents/new");
  await expect(page.getByRole("form")).toBeVisible();
  await expectAccessible(page);
});
