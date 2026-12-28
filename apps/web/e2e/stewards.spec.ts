import { expect, type Page, test } from "./fixtures";
import en from "../messages/en.json";
import { accountEmail } from "../scripts/local-fixture.mjs";
import { as, capture, count, SINAI, sql, tokenOf, unfold, unique, writeError } from "./staff";
import { api, expectAccessible, freshCode, signIn } from "./support";

// FE-5b: the document record and the actions on a booked service, on the local stack. The manager is a Sinai Trips
// department manager (UPLOAD_DOCUMENT, CREATE_DOCUMENT_VERSION, ARCHIVE_DOCUMENT, REASSIGN_BOOKING_ITEM, ASSIGN_SUPPLIER,
// CREATE_BOOKING_ITEM); the steward a branch manager (ARCHIVE_DOCUMENT, CORRECT_PASSENGER_MANIFEST); the keeper a CEO
// (legal hold, finance review and withdrawal; TOTP). Every rule is the database's (add_document_version,
// archive_document, set_document_legal_hold, reassign_booking_item, correct_passenger_manifest, link_internal_supplier,
// request_finance_approval, review_finance_approval, withdraw_finance_approval, RLS); the test checks that the app shows
// it and that one request leaves one change.
const D = en.Documents;
const B = en.Bookings;
type Db = ReturnType<typeof api>;
const pdf = (name: string) => ({ name, mimeType: "application/pdf", buffer: Buffer.from(`%PDF-1.4\n% ${name}\n%%EOF\n`) });
const versions = (id: string) => count(`select count(*) from public.document_versions where document_id = '${id}'`);
/** The name of the file people open: the document's current version. */
const current = (id: string) =>
  sql(`select v.file_name from public.documents d join public.document_versions v on v.id = d.current_version_id where d.id = '${id}'`);
const doc = (id: string, column: string) => sql(`select ${column} from public.documents where id = '${id}'`);
const item = (id: string, column: string) => sql(`select ${column} from public.booking_items where id = '${id}'`);
const approvals = (id: string, status: string) =>
  count(`select count(*) from public.approval_requests where booking_item_id = '${id}' and approval_status_code = '${status}'`);

/** Uploads a contract on the first booking the caller can see and opens its record from the list; returns its id. */
async function uploadAndOpen(page: Page, title: string) {
  await page.goto("/en/app/documents/new");
  const form = page.getByRole("form", { name: D.new });
  const first = await form.locator("#targetId option:not([disabled])").first().getAttribute("value");
  await form.locator("#targetId").selectOption(first!);
  await form.locator("#file").setInputFiles(pdf("contract.pdf"));
  await form.locator("#documentType").selectOption("contract");
  await form.locator("#title").fill(title);
  await form.getByRole("button", { name: D.upload }).click();
  await expect(page).toHaveURL(/\/en\/app\/documents$/, { timeout: 20_000 });
  // Found by its unique title, never by its place on a list a shared stack grows (FE-SPEC S4 lessons).
  await page.goto(`/en/app/documents?q=${encodeURIComponent(title)}`);
  await page.getByRole("link", { name: title, exact: true }).click();
  await expect(page).toHaveURL(/\/en\/app\/documents\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  return page.url().split("/").pop()!;
}

/** A customer with two travellers, a booking and one hotel service that waits for finance; the first traveller is on it. */
async function bookedService(db: Db, name: string) {
  const call = async (fn: string, body: object) => {
    const answer = await db.rpc(fn, body);
    expect(answer.status(), fn).toBe(200);
    return (await answer.json()) as string;
  };
  const customer = await call("create_customer", { p_customer_type_code: "person", p_full_name: name, p_branch_id: SINAI.branch });
  const booking = await call("create_booking", { p_customer_id: customer, p_title: "Sharm conference", p_branch_id: SINAI.branch, p_department_id: SINAI.sales });
  const service = await call("create_booking_item", {
    p_booking_id: booking,
    p_service_type_code: "hotel",
    p_currency_code: "EGP",
    p_cost_amount: 3000,
    p_selling_amount: 3900,
    p_finance_approval_required: true,
  });
  const first = await call("create_passenger", { p_customer_id: customer, p_first_name: "Omar", p_family_name: unique("Saleh") });
  const second = await call("create_passenger", { p_customer_id: customer, p_first_name: "Nour", p_family_name: unique("Saleh") });
  await call("link_passenger_to_booking_item", { p_booking_item_id: service, p_passenger_id: first });
  return { booking, service, first, second };
}

test("a manager adds a document version once per send, a steward archives it with a reason, another company sees nothing", async ({ page, browser }) => {
  test.setTimeout(120_000);
  await as(page, "manager");
  const title = unique("Hotel contract");
  const id = await uploadAndOpen(page, title);
  await expect(page.getByTestId("document-version")).toHaveCount(1);
  await expect(page.getByRole("region", { name: D.details })).toBeVisible();
  await expectAccessible(page);

  // The version form's own post, stopped and sent twice by the test: one new version. Its file goes from the page to
  // storage only after an answered post, so the version waits and the first file stays the one people open.
  const form = await unfold(page, D.addVersion);
  const add = async () => {
    await form.locator("#version-file").setInputFiles(pdf("contract-signed.pdf"));
    await form.getByRole("button", { name: D.addVersion }).click();
  };
  const send = await capture(page, add);
  for (let i = 0; i < 2; i++) expect((await send(page.request)).status()).toBeLessThan(400);
  expect([versions(id), current(id)]).toEqual([2, "contract.pdf"]);
  // The page never saw an answer and says so. The same file sent again from it is the same version, and now the current
  // one; the first post sent once more after that changes nothing.
  await expect(writeError(page)).toContainText(en.Crm.write.error.unsure);
  await add();
  await expect.poll(() => current(id), { timeout: 20_000 }).toBe("contract-signed.pdf");
  expect((await send(page.request)).status()).toBeLessThan(400);
  expect([versions(id), current(id)]).toEqual([2, "contract-signed.pdf"]);
  await page.reload();
  await expect(page.getByTestId("document-version")).toHaveCount(2);
  await expect(page.getByTestId("document-version").filter({ hasText: D.current })).toContainText("contract-signed.pdf");
  // A department manager may archive (ARCHIVE_DOCUMENT) but holds no MANAGE_TENANT_SETTINGS: no legal hold form.
  await expect(page.locator(`form[aria-label="${D.archive}"]`)).toHaveCount(1);
  await expect(page.locator(`form[aria-label="${D.placeHold}"]`)).toHaveCount(0);

  // The steward archives: no reason, no send (the field is required); with one, archived once and out of the list.
  const stewardContext = await browser.newContext();
  const steward = await stewardContext.newPage();
  await as(steward, "steward");
  await steward.goto(`/en/app/documents/${id}`);
  const archive = await unfold(steward, D.archive);
  await archive.getByRole("button", { name: D.archive }).click();
  await expect(archive.locator("#archive-reason:invalid")).toHaveCount(1);
  expect(doc(id, "is_archived")).toBe("f");
  await archive.locator("#archive-reason").fill("Superseded by the signed contract");
  const archiving = await capture(steward, () => archive.getByRole("button", { name: D.archive }).click());
  for (let i = 0; i < 2; i++) expect((await archiving(steward.request)).status()).toBeLessThan(400);
  expect(doc(id, "is_archived || ':' || archive_reason")).toBe("true:Superseded by the signed contract");
  await steward.reload();
  await expect(steward.getByTestId("document-archived")).toBeVisible();
  await expect(steward.locator(`form[aria-label="${D.archive}"]`)).toHaveCount(0);
  await expect(steward.locator(`form[aria-label="${D.addVersion}"]`)).toHaveCount(0);
  await steward.goto(`/en/app/documents?q=${encodeURIComponent(title)}`);
  await expect(steward.getByTestId("document-row").filter({ hasText: title })).toHaveCount(0);
  await stewardContext.close();

  // Another company: the not-found boundary (the page streams, so the answer is 200), never the title.
  const otherContext = await browser.newContext();
  const other = await otherContext.newPage();
  await as(other, "other");
  await other.goto(`/en/app/documents/${id}`);
  await expect(other.getByRole("heading", { level: 1, name: en.NotFound.title })).toBeVisible();
  await expect(other.getByText(title)).toHaveCount(0);
  await otherContext.close();
});

test("a manager reassigns, links and asks finance once per send; a steward corrects the manifest; a seller sees none of it", async ({ page, browser, request }) => {
  test.setTimeout(120_000);
  await as(page, "manager");
  const db = api(request, await tokenOf(page.context()));
  const { booking, service, second } = await bookedService(db, unique("Hala Mansour"));
  await page.goto(`/en/app/bookings/${booking}`);
  const line = page.getByTestId("booking-item");
  await expect(line).toHaveCount(1);
  await expectAccessible(page);

  // Reassign: a reason with no new owner is refused by the app and writes nothing; with an owner, one change.
  const reassign = await unfold(page, B.reassign, line);
  await reassign.locator(`[id="${service}-reassign-reason"]`).fill("Handover to operations");
  await reassign.getByRole("button", { name: B.reassign }).click();
  await expect(writeError(page)).toBeVisible();
  expect(item(service, "coalesce(reassignment_reason, '')")).toBe("");
  const owner = page.locator(`[id="${service}-reassign-operationalOwner"]`);
  const chosen = (await owner.locator("option").nth(1).getAttribute("value"))!;
  await owner.selectOption(chosen);
  await page.locator(`[id="${service}-reassign-reason"]`).fill("Handover to operations");
  const handover = await capture(page, () => page.getByRole("form", { name: B.reassign }).getByRole("button", { name: B.reassign }).click());
  for (let i = 0; i < 2; i++) expect((await handover(page.request)).status()).toBeLessThan(400);
  expect(item(service, "operational_owner_user_id || ':' || reassignment_reason")).toBe(`${chosen}:Handover to operations`);
  await page.reload();
  await expect(line.locator("dt", { hasText: B.operationalOwner })).toHaveCount(1);

  // An internal provider at the default unit, its post replayed: one link, named in the line's history.
  const link = await unfold(page, B.internalLink, line);
  const sending = await capture(page, () => link.getByRole("button", { name: B.internalLink }).click());
  for (let i = 0; i < 2; i++) expect((await sending(page.request)).status()).toBeLessThan(400);
  expect(count(`select count(*) from public.internal_supplier_links where booking_item_id = '${service}'`)).toBe(1);
  await page.reload();
  await expect(line.getByTestId("internal-links").locator("li")).toHaveCount(1);

  // Finance: one pending request however often the post is sent; the request form gives way to the review.
  const ask = await unfold(page, B.financeRequest, line);
  const asking = await capture(page, () => ask.getByRole("button", { name: B.financeRequest }).click());
  for (let i = 0; i < 2; i++) expect((await asking(page.request)).status()).toBeLessThan(400);
  expect(approvals(service, "pending")).toBe(1);
  await page.reload();
  await expect(line.getByTestId("approvals").locator('li[data-status="pending"]')).toHaveCount(1);
  await expect(line.locator(`form[aria-label="${B.financeRequest}"]`)).toHaveCount(0);
  // The manager may cancel the request (CREATE_BOOKING_ITEM) but not decide it (APPROVE_FINANCE).
  const review = await unfold(page, B.financeReview, line);
  await expect(review.getByRole("button", { name: B.cancelRequest })).toBeVisible();
  await expect(review.getByRole("button", { name: B.approve })).toHaveCount(0);
  // No manifest correction and no withdrawal for a department manager.
  await expect(line.locator(`form[aria-label="${B.manifest}"]`)).toHaveCount(0);
  await expect(line.locator(`form[aria-label="${B.financeWithdraw}"]`)).toHaveCount(0);

  // Cancelled by the one who asked: closed once however often it is sent, never approved, and finance can be asked again.
  const cancelling = await capture(page, () => review.getByRole("button", { name: B.cancelRequest }).click());
  for (let i = 0; i < 2; i++) expect((await cancelling(page.request)).status()).toBeLessThan(400);
  expect(["pending", "approved", "cancelled"].map((status) => approvals(service, status))).toEqual([0, 0, 1]);
  await page.reload();
  await expect(line.getByTestId("approvals").locator('li[data-status="cancelled"]')).toHaveCount(1);
  await expect(line.locator(`form[aria-label="${B.financeReview}"]`)).toHaveCount(0);
  await expect(line.locator(`form[aria-label="${B.financeRequest}"]`)).toHaveCount(1);

  // The steward points the traveller entry at the right passenger, with a reason: one change.
  const stewardContext = await browser.newContext();
  const steward = await stewardContext.newPage();
  await as(steward, "steward");
  await steward.goto(`/en/app/bookings/${booking}`);
  const stewardLine = steward.getByTestId("booking-item");
  const manifest = await unfold(steward, B.manifest, stewardLine);
  await manifest.locator(`[id="${service}-manifest-passengerId"]`).selectOption(second);
  await manifest.locator(`[id="${service}-manifest-reason"]`).fill("Wrong traveller on the rooming list");
  const correcting = await capture(steward, () => manifest.getByRole("button", { name: B.manifest }).click());
  for (let i = 0; i < 2; i++) expect((await correcting(steward.request)).status()).toBeLessThan(400);
  expect(sql(`select string_agg(passenger_id::text, ',') from public.booking_item_passengers where booking_item_id = '${service}'`)).toBe(second);
  await stewardContext.close();

  // A seller of the same company: the booking may be visible, but none of these actions is offered.
  const sellerContext = await browser.newContext();
  const seller = await sellerContext.newPage();
  await as(seller, "seller");
  await seller.goto(`/en/app/bookings/${booking}`);
  for (const name of [B.reassign, B.manifest, B.internalLink, B.financeWithdraw])
    await expect(seller.locator(`form[aria-label="${name}"]`)).toHaveCount(0);
  await expect(seller.getByRole("button", { name: B.approve })).toHaveCount(0);
  await sellerContext.close();
});

test("a CEO holds and releases a document, approves a finance request and withdraws the requirement, each once", async ({ page, request }) => {
  test.setTimeout(120_000);
  // High risk: the CEO enrols TOTP before the workspace opens. The seed resets the factor every run.
  await signIn(page, "en", accountEmail(test.info().project.name, "keeper"), en.SignIn);
  await expect(page).toHaveURL(/\/en\/mfa$/);
  await page.getByRole("button", { name: en.Mfa.start }).click();
  const secret = await page.getByTestId("totp-secret").inputValue();
  await page.getByLabel(en.Mfa.code).fill((await freshCode(secret)).code);
  await page.getByRole("button", { name: en.Mfa.confirm }).click();
  await expect(page).toHaveURL(/\/en\/app$/);

  // Legal hold: placed with a reason once per send, shown, then released.
  const id = await uploadAndOpen(page, unique("Passport scan register"));
  const hold = await unfold(page, D.placeHold);
  await hold.locator("#hold-reason").fill("Audit request");
  const holding = await capture(page, () => hold.getByRole("button", { name: D.placeHold }).click());
  for (let i = 0; i < 2; i++) expect((await holding(page.request)).status()).toBeLessThan(400);
  expect(doc(id, "legal_hold_active || ':' || legal_hold_reason")).toBe("true:Audit request");
  await page.reload();
  await expect(page.getByTestId("document-hold")).toBeVisible();
  const release = await unfold(page, D.releaseHold);
  await release.locator("#hold-reason").fill("Audit closed");
  await release.getByRole("button", { name: D.releaseHold }).click();
  await expect(page.getByTestId("document-hold")).toHaveCount(0);
  expect(doc(id, "legal_hold_active")).toBe("f");

  // A pending finance request, approved once per send.
  const db = api(request, await tokenOf(page.context()));
  const { booking, service } = await bookedService(db, unique("Sherif Kamal"));
  expect((await db.rpc("request_finance_approval", { p_booking_item_id: service, p_reason: "Supplier prepayment" })).status()).toBe(200);
  await page.goto(`/en/app/bookings/${booking}`);
  const line = page.getByTestId("booking-item");
  // The price changed after the page was read: the approval is refused and nothing is decided until it is read again.
  const outdated = await unfold(page, B.financeReview, line);
  sql(`update public.booking_items set selling_amount = 3950 where id = '${service}'`);
  await outdated.getByRole("button", { name: B.approve }).click();
  await expect(writeError(page)).toHaveText(en.Crm.write.error.stale);
  expect(approvals(service, "pending")).toBe(1);
  expect(approvals(service, "approved")).toBe(0);
  // Read again, the page names both prices and offers no approval of the old one; the database refuses it too.
  await page.reload();
  const moved = line.getByTestId("price-moved");
  await expect(moved).toContainText("3,900");
  await expect(moved).toContainText("3,950");
  const superseded = await unfold(page, B.financeReview, line);
  await expect(superseded.getByRole("button", { name: B.approve })).toHaveCount(0);
  await expect(superseded.getByRole("button", { name: B.reject })).toBeVisible();
  await expect(superseded.getByRole("button", { name: B.cancelRequest })).toBeVisible();
  const pending = () => sql(`select id from public.approval_requests where booking_item_id = '${service}' and approval_status_code = 'pending'`);
  const outdatedRequest = pending();
  const forced = await db.rpc("review_finance_approval", { p_approval_request_id: outdatedRequest, p_decision: "approved" });
  expect(forced.status()).toBe(400);
  expect((await forced.json()).message).toContain("the price has changed since this approval was requested");
  expect(approvals(service, "pending")).toBe(1);
  expect(approvals(service, "approved")).toBe(0);
  expect(item(service, "finance_approval_status_code")).toBe("pending");
  expect(Number(item(service, "selling_amount"))).toBe(3950);
  // One step asks again: the outdated request is cancelled and one new request names the new price, however often it is sent.
  const again = await unfold(page, B.financeAgain, line);
  const askingAgain = await capture(page, () => again.getByRole("button", { name: B.financeAgain }).click());
  for (let i = 0; i < 2; i++) expect((await askingAgain(page.request)).status()).toBeLessThan(400);
  expect(approvals(service, "cancelled")).toBe(1);
  expect(approvals(service, "pending")).toBe(1);
  expect(pending()).not.toBe(outdatedRequest);
  expect(Number(sql(`select requested_selling_amount from public.approval_requests where id = '${pending()}'`))).toBe(3950);
  // A changed cost is private to finance, so the page cannot name it: the approval is refused and changes nothing.
  sql(`update public.booking_items set cost_amount = 3100 where id = '${service}'`);
  await page.reload();
  await expect(moved).toHaveCount(0);
  const costMoved = await unfold(page, B.financeReview, line);
  await costMoved.getByRole("button", { name: B.approve }).click();
  await expect(writeError(page)).toHaveText(en.Crm.write.error.priceChanged);
  expect(approvals(service, "pending")).toBe(1);
  expect(approvals(service, "approved")).toBe(0);
  expect(item(service, "finance_approval_status_code")).toBe("pending");
  // The way out is on the page: cancel that request, ask for approval, approve the new one.
  await costMoved.getByRole("button", { name: B.cancelRequest }).click();
  const fresh = await unfold(page, B.financeRequest, line);
  expect(approvals(service, "cancelled")).toBe(2);
  await fresh.getByRole("button", { name: B.financeRequest }).click();
  const review = await unfold(page, B.financeReview, line);
  expect(approvals(service, "pending")).toBe(1);
  const approving = await capture(page, () => review.getByRole("button", { name: B.approve }).click());
  for (let i = 0; i < 2; i++) expect((await approving(page.request)).status()).toBeLessThan(400);
  expect(approvals(service, "approved")).toBe(1);
  expect(approvals(service, "pending")).toBe(0);
  expect(approvals(service, "cancelled")).toBe(2);
  expect(item(service, "finance_approval_status_code")).toBe("approved");

  // Once granted, the requirement stands (app.guard_booking_item_financials): no withdrawal is offered.
  await page.reload();
  await expect(line.getByTestId("approvals").locator('li[data-status="approved"]')).toHaveCount(1);
  await expect(line.locator(`form[aria-label="${B.financeWithdraw}"]`)).toHaveCount(0);

  // A second service still waiting: withdrawing takes a reason, cancels its pending request, and waits for no one.
  const made = await db.rpc("create_booking_item", {
    p_booking_id: booking,
    p_service_type_code: "transport",
    p_currency_code: "EGP",
    p_cost_amount: 400,
    p_selling_amount: 520,
    p_finance_approval_required: true,
  });
  expect(made.status()).toBe(200);
  const waiting = (await made.json()) as string;
  expect((await db.rpc("request_finance_approval", { p_booking_item_id: waiting, p_reason: "Coach deposit" })).status()).toBe(200);
  await page.reload();
  const second = page.getByTestId("booking-item").filter({ has: page.locator(`[id="${waiting}-withdraw-reason"]`) });
  const withdraw = await unfold(page, B.financeWithdraw, second);
  await withdraw.locator(`[id="${waiting}-withdraw-reason"]`).fill("Paid from the corporate account");
  const withdrawing = await capture(page, () => withdraw.getByRole("button", { name: B.financeWithdraw }).click());
  for (let i = 0; i < 2; i++) expect((await withdrawing(page.request)).status()).toBeLessThan(400);
  expect(item(waiting, "finance_approval_required || ':' || finance_approval_withdrawal_reason")).toBe("false:Paid from the corporate account");
  expect(approvals(waiting, "cancelled")).toBe(1);
  expect(approvals(waiting, "pending")).toBe(0);

  // Arabic: both pages right to left, with their panels, and accessible.
  await page.goto(`/ar/app/documents/${id}`);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByTestId("document-version")).toHaveCount(1);
  await expectAccessible(page);
  await page.goto(`/ar/app/bookings/${booking}`);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByTestId("booking-item")).toHaveCount(2);
  await expectAccessible(page);
});
