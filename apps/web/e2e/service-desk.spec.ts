import { expect, type Page, test } from "./fixtures";
import en from "../messages/en.json";
import { as, capture, count, SINAI, sql, tokenOf, unique, userId } from "./staff";
import { api, expectAccessible } from "./support";

// FE-6: the service desk on the local stack. The writer is a Sinai Trips seller (an employee: CREATE_SERVICE_REQUEST,
// CREATE_COMPLAINT, RESOLVE_*, SEND_MESSAGE and CLOSE_CONVERSATION, not ESCALATE_CONVERSATION). Every rule is the
// database's (create_*, advance_*, start_conversation, send_conversation_message, RLS); the test checks that the app shows
// it, offers only what the caller may do, and that one request leaves one row.
const R = en.ServiceRequests;
const C = en.Complaints;
const V = en.Conversations;
type Db = ReturnType<typeof api>;

const field = (table: string, id: string, column: string) => sql(`select ${column} from public.${table} where id = '${id}'`);
const rowsOf = (table: string, customer: string) => count(`select count(*) from public.${table} where customer_id = '${customer}'`);
const messagesOf = (id: string) => count(`select count(*) from public.conversation_messages where conversation_id = '${id}'`);
const reasonOf = (id: string, state: string) => sql(`select reason from public.events where entity_id = '${id}' and new_state = '${state}' order by created_at desc limit 1`);
const movesOf = (page: Page, name: string) => page.getByRole("form", { name });

async function newCustomer(db: Db, name: string) {
  const made = await db.rpc("create_customer", { p_customer_type_code: "person", p_full_name: name, p_branch_id: SINAI.branch });
  expect(made.status()).toBe(200);
  return (await made.json()) as string;
}

async function made(response: Awaited<ReturnType<Db["rpc"]>>) {
  expect(response.status()).toBe(200);
  return (await response.json()) as string;
}

test("two cases of one title filed from two open forms stay two, and the longest Arabic message goes once per send", async ({ page, request }) => {
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const customerId = await newCustomer(db, unique("Rania Adel"));
  const long = "رحلة شرم الشيخ ".repeat(400).slice(0, 3999) + "م";
  for (const [path, form, button, table] of [
    ["service-requests", R.new, R.create, "service_requests"],
    ["complaints", C.new, C.create, "complaints"],
  ] as const) {
    const sends = [];
    for (const description of ["The outbound flight.", long]) {
      await page.goto(`/en/app/${path}/new?customer=${customerId}`);
      const open = page.getByRole("form", { name: form });
      await open.locator("#title").fill("Late departure");
      await open.locator("#kind").selectOption({ index: 1 });
      await open.locator("#description").fill(description);
      sends.push(await capture(page, () => open.getByRole("button", { name: button }).click()));
    }
    for (const send of [...sends, ...sends]) expect.soft((await send(page.request)).status(), path).toBeLessThan(400);
    expect.soft(count(`select count(*) from public.${table} where customer_id = '${customerId}'`), path).toBe(2);
  }

  const talk = await made(await db.rpc("start_conversation", { p_channel_code: "whatsapp", p_customer_id: customerId }));
  await page.goto(`/en/app/conversations/${talk}`);
  const composer = page.getByRole("form", { name: V.send });
  await composer.locator("#body").fill(long);
  const send = await capture(page, () => composer.getByRole("button", { name: V.send }).click());
  for (let i = 0; i < 2; i++) expect.soft((await send(page.request)).status(), "long message").toBeLessThan(400);
  expect(sql(`select count(*) || ':' || max(length(message_text)) from public.conversation_messages where conversation_id = '${talk}'`)).toBe("1:4000");
});

test("a seller logs a service request from the customer's page once per send and works it to closed", async ({ page, request }) => {
  test.setTimeout(90_000);
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const name = unique("Yasmin Fawzy");
  const customerId = await newCustomer(db, name);

  // The customer's page offers a request; the new page names the customer.
  await page.goto(`/en/app/customers/${customerId}`);
  const section = page.getByRole("region", { name: R.title });
  await expect(section.getByText(R.noneHere)).toBeVisible();
  await section.getByRole("link", { name: R.new }).click();
  const form = page.getByRole("form", { name: R.new });
  await expect(form.getByText(name)).toBeVisible();
  await form.locator("#title").fill("Move the return flight a day later");
  await form.locator("#kind").selectOption("flight_change");
  await form.locator("#severity").selectOption("high");
  await form.locator("#description").fill("The customer asked by phone.");
  await expectAccessible(page);

  // The form's own post, sent twice more after the browser's send was stopped: one request.
  const create = await capture(page, () => form.getByRole("button", { name: R.create }).click());
  expect(rowsOf("service_requests", customerId)).toBe(0);
  for (let i = 0; i < 2; i++) expect((await create(page.request)).status()).toBeLessThan(400);
  expect(rowsOf("service_requests", customerId)).toBe(1);
  const id = sql(`select id from public.service_requests where customer_id = '${customerId}'`);
  expect(sql(`select service_request_status_code || ':' || service_request_type_code || ':' || service_request_severity_code || ':' || owner_user_id from public.service_requests where id = '${id}'`)).toBe(
    `requested:flight_change:high:${userId("seller")}`,
  );

  // Worked: in progress, resolved with a note kept in its history, then closed.
  await page.goto(`/en/app/service-requests/${id}`);
  await expect(page.getByRole("heading", { level: 1, name: "Move the return flight a day later" })).toBeVisible();
  await expect(page.getByText("The customer asked by phone.")).toBeVisible();
  await expectAccessible(page);
  const moves = movesOf(page, R.moves);
  await moves.getByRole("button", { name: R.move.in_progress, exact: true }).click();
  await expect.poll(() => field("service_requests", id, "service_request_status_code")).toBe("in_progress");
  // The moves form is keyed by status: fill the note only once the in-progress moves are shown, not into the old form.
  await expect(moves.getByRole("button", { name: R.move.resolved, exact: true })).toBeVisible();
  await moves.locator("#reason").fill("New ticket issued");
  await moves.getByRole("button", { name: R.move.resolved, exact: true }).click();
  await expect.poll(() => field("service_requests", id, "service_request_status_code")).toBe("resolved");
  expect(reasonOf(id, "resolved")).toBe("New ticket issued");
  expect(field("service_requests", id, "resolved_at")).not.toBe("");
  await expect(moves.getByRole("button", { name: R.move.closed, exact: true })).toBeVisible();
  await moves.getByRole("button", { name: R.move.closed, exact: true }).click();
  await expect.poll(() => field("service_requests", id, "service_request_status_code")).toBe("closed");
  await expect(moves.getByRole("button", { name: R.move.in_progress, exact: true })).toBeVisible();

  // The customer's page and the list both show it.
  await page.goto(`/en/app/customers/${customerId}`);
  await expect(page.getByRole("region", { name: R.title }).getByTestId("service-request-row")).toHaveCount(1);
  await page.goto(`/en/app/service-requests?status=closed&q=${encodeURIComponent("Move the return flight a day later")}`);
  await expect(page.getByTestId("service-request-row").filter({ hasText: "Move the return flight a day later" }).first()).toBeVisible();
});

test("a complaint found through the picker is acknowledged and resolved with its note", async ({ page, request }) => {
  test.setTimeout(90_000);
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const name = unique("Adel Ramzy");
  const customerId = await newCustomer(db, name);

  // The picker finds the customer by name and opens the form for them.
  await page.goto("/en/app/complaints/new");
  await page.getByRole("searchbox", { name: C.pick }).fill(name);
  await page.getByRole("search", { name: C.pick }).getByRole("button", { name: en.Crm.searchSubmit }).click();
  await page.getByTestId("case-customer").filter({ hasText: name }).getByRole("link").click();
  await expect(page).toHaveURL(new RegExp(`customer=${customerId}`));
  const form = page.getByRole("form", { name: C.new });
  const title = unique("Hotel room not as booked");
  await form.locator("#title").fill(title);
  await form.locator("#kind").selectOption("service_quality");
  await form.getByRole("button", { name: C.create }).click();
  await expect(page).toHaveURL(/\/en\/app\/complaints\/[0-9a-f-]{36}$/);
  expect(rowsOf("complaints", customerId)).toBe(1);
  const id = sql(`select id from public.complaints where customer_id = '${customerId}'`);
  expect(field("complaints", id, "complaint_status_code || ':' || complaint_severity_code")).toBe("new:normal");

  // Acknowledged, worked; when resolving is offered the note is labelled as the resolution, and it is kept on the complaint.
  const moves = movesOf(page, C.moves);
  await expect(moves.getByLabel(C.reason)).toBeVisible();
  await moves.getByRole("button", { name: C.move.acknowledged, exact: true }).click();
  await expect.poll(() => field("complaints", id, "complaint_status_code")).toBe("acknowledged");
  await moves.getByRole("button", { name: C.move.in_progress, exact: true }).click();
  await expect.poll(() => field("complaints", id, "complaint_status_code")).toBe("in_progress");
  await expect(moves.getByLabel(C.resolution)).toBeVisible();
  await moves.getByLabel(C.resolution).fill("Moved to a sea-view room and refunded one night");
  await moves.getByRole("button", { name: C.move.resolved, exact: true }).click();
  await expect.poll(() => field("complaints", id, "complaint_status_code")).toBe("resolved");
  expect(field("complaints", id, "resolution_notes")).toBe("Moved to a sea-view room and refunded one night");
  await expect(page.getByRole("region", { name: C.details }).getByText("Moved to a sea-view room and refunded one night")).toBeVisible();
  await expectAccessible(page);
  await moves.getByRole("button", { name: C.move.closed, exact: true }).click();
  await expect.poll(() => field("complaints", id, "complaint_status_code")).toBe("closed");

  await page.goto(`/en/app/customers/${customerId}`);
  await expect(page.getByRole("region", { name: C.title }).getByTestId("complaint-row")).toHaveCount(1);
});

test("a conversation started without a customer takes one message per send, refuses the seller's escalation and closes", async ({ page, request }) => {
  test.setTimeout(90_000);
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));

  // From the menu, without a customer: the title says so.
  await page.goto("/en/app/conversations/new");
  await page.getByRole("link", { name: V.withoutCustomer }).click();
  await expect(page).toHaveURL(/customer=none/);
  const form = page.getByRole("form", { name: V.new });
  await expect(form.getByText(V.noCustomer)).toBeVisible();
  await form.locator("#channel").selectOption("whatsapp");
  await form.getByRole("button", { name: V.create }).click();
  await expect(page).toHaveURL(/\/en\/app\/conversations\/[0-9a-f-]{36}$/);
  const id = page.url().split("/").pop()!;
  expect(field("conversations", id, "conversation_status_code || ':' || channel_code || ':' || coalesce(customer_id::text, '-')")).toBe("open:whatsapp:-");
  await expect(page.getByRole("heading", { level: 1, name: `${V.noCustomer} · ${en.Crm.channel.whatsapp}` })).toBeVisible();
  await expect(page.getByText(V.noMessages)).toBeVisible();

  // A message from the customer, its post replayed: one message, shown in the thread.
  const body = unique("Can we add a night in Dahab?");
  const composer = page.getByRole("form", { name: V.send });
  await composer.locator("#direction").selectOption("inbound");
  await composer.locator("#body").fill(body);
  const send = await capture(page, () => composer.getByRole("button", { name: V.send }).click());
  for (let i = 0; i < 2; i++) expect((await send(page.request)).status()).toBeLessThan(400);
  expect(messagesOf(id)).toBe(1);
  expect(sql(`select message_direction_code || ':' || sender_type_code from public.conversation_messages where conversation_id = '${id}'`)).toBe("inbound:customer");
  await page.goto(`/en/app/conversations/${id}`);
  await expect(page.getByTestId("conversation-thread").getByTestId("conversation-message")).toHaveCount(1);
  await expect(page.getByTestId("conversation-message")).toContainText(body);
  await expectAccessible(page);

  // Assigned; Escalate needs ESCALATE_CONVERSATION, which a seller lacks: not offered, and the database refuses it.
  const moves = movesOf(page, V.moves);
  await moves.getByRole("button", { name: V.move.assigned, exact: true }).click();
  await expect.poll(() => field("conversations", id, "conversation_status_code")).toBe("assigned");
  await expect(moves.getByRole("button", { name: V.move.closed, exact: true })).toBeVisible();
  await expect(moves.getByRole("button", { name: V.move.escalated, exact: true })).toHaveCount(0);
  expect((await db.rpc("advance_conversation", { p_conversation_id: id, p_to_status: "escalated" })).status()).toBeGreaterThanOrEqual(400);
  expect(field("conversations", id, "conversation_status_code")).toBe("assigned");

  // Closed: the composer gives way to the reason, and the database refuses a message.
  await moves.getByRole("button", { name: V.move.closed, exact: true }).click();
  await expect.poll(() => field("conversations", id, "conversation_status_code")).toBe("closed");
  await expect(page.getByText(V.closedNote)).toBeVisible();
  await expect(page.getByRole("form", { name: V.send })).toHaveCount(0);
  const refused = await db.rpc("send_conversation_message", { p_conversation_id: id, p_message_direction_code: "outbound", p_sender_type_code: "user", p_body: "late" });
  expect(refused.status()).toBeGreaterThanOrEqual(400);
  expect(messagesOf(id)).toBe(1);
  await expect(moves.getByRole("button", { name: V.move.open, exact: true })).toBeVisible();
});

test("another company sees, moves and writes to none of a company's desk records", async ({ page, browser, request }) => {
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const customerId = await newCustomer(db, unique("Laila Hamdy"));
  const requestTitle = unique("Visa follow-up");
  const complaintTitle = unique("Lost baggage");
  const requestId = await made(await db.rpc("create_service_request", { p_customer_id: customerId, p_title: requestTitle, p_service_request_type_code: "visa_follow_up" }));
  const complaintId = await made(await db.rpc("create_complaint", { p_customer_id: customerId, p_title: complaintTitle, p_complaint_category_code: "baggage" }));
  const conversationId = await made(await db.rpc("start_conversation", { p_channel_code: "phone", p_customer_id: customerId }));

  const otherContext = await browser.newContext();
  const other = await otherContext.newPage();
  await as(other, "other");
  await other.goto(`/en/app/service-requests?q=${encodeURIComponent(requestTitle)}`);
  await expect(other.getByTestId("service-request-row").filter({ hasText: requestTitle })).toHaveCount(0);
  await other.goto(`/en/app/complaints?q=${encodeURIComponent(complaintTitle)}`);
  await expect(other.getByTestId("complaint-row").filter({ hasText: complaintTitle })).toHaveCount(0);
  // The pages stream (Partial Prerender), so Next.js answers 200 and renders the not-found boundary (adversarial.spec).
  for (const path of [`/en/app/service-requests/${requestId}`, `/en/app/complaints/${complaintId}`, `/en/app/conversations/${conversationId}`]) {
    await other.goto(path);
    await expect(other.getByRole("heading", { level: 1, name: en.NotFound.title }), path).toBeVisible();
  }
  await expect(other.getByText(requestTitle)).toHaveCount(0);
  await other.goto(`/en/app/service-requests/new?customer=${customerId}`);
  await expect(other.getByText(R.unknownCustomer)).toBeVisible();
  await expect(other.getByRole("form", { name: R.new })).toHaveCount(0);
  await other.goto(`/en/app/conversations/new?customer=${customerId}`);
  await expect(other.getByText(V.unknownCustomer)).toBeVisible();
  const foreign = api(request, await tokenOf(otherContext));
  await otherContext.close();

  const refused = [
    await foreign.rpc("advance_service_request", { p_service_request_id: requestId, p_to_status: "in_progress" }),
    await foreign.rpc("advance_complaint", { p_complaint_id: complaintId, p_to_status: "acknowledged" }),
    await foreign.rpc("advance_conversation", { p_conversation_id: conversationId, p_to_status: "assigned" }),
    await foreign.rpc("send_conversation_message", { p_conversation_id: conversationId, p_message_direction_code: "outbound", p_sender_type_code: "user", p_body: "hello" }),
    await foreign.rpc("create_service_request", { p_customer_id: customerId, p_title: "x", p_service_request_type_code: "other" }),
    await foreign.rpc("create_complaint", { p_customer_id: customerId, p_title: "x", p_complaint_category_code: "other" }),
    await foreign.rpc("start_conversation", { p_channel_code: "phone", p_customer_id: customerId }),
  ];
  for (const r of refused) expect(r.status()).toBeGreaterThanOrEqual(400);
  expect(field("service_requests", requestId, "service_request_status_code")).toBe("requested");
  expect(field("complaints", complaintId, "complaint_status_code")).toBe("new");
  expect(field("conversations", conversationId, "conversation_status_code")).toBe("open");
  expect(messagesOf(conversationId)).toBe(0);
  expect(rowsOf("service_requests", customerId)).toBe(1);
  expect(rowsOf("complaints", customerId)).toBe(1);
  expect(rowsOf("conversations", customerId)).toBe(1);
});

test("the service desk reads in both languages at this width, and a phone reaches it under More", async ({ page, request }) => {
  test.setTimeout(120_000);
  await as(page, "seller");
  const db = api(request, await tokenOf(page.context()));
  const customerId = await newCustomer(db, unique("Omar Lotfy"));
  const requestId = await made(await db.rpc("create_service_request", { p_customer_id: customerId, p_title: "Extra bag", p_service_request_type_code: "extra_baggage" }));
  const complaintId = await made(await db.rpc("create_complaint", { p_customer_id: customerId, p_title: "Late pickup", p_complaint_category_code: "supplier_issue" }));
  const conversationId = await made(await db.rpc("start_conversation", { p_channel_code: "email", p_customer_id: customerId }));
  await made(await db.rpc("send_conversation_message", { p_conversation_id: conversationId, p_message_direction_code: "inbound", p_sender_type_code: "customer", p_body: "مرحبا، أريد تغيير الموعد" }));

  const paths = [
    "/app/service-requests",
    "/app/service-requests/new",
    `/app/service-requests/${requestId}`,
    "/app/complaints",
    `/app/complaints/new?customer=${customerId}`,
    `/app/complaints/${complaintId}`,
    "/app/conversations",
    "/app/conversations/new",
    `/app/conversations/${conversationId}`,
  ];
  for (const locale of ["en", "ar"] as const) {
    for (const path of paths) {
      await page.goto(`/${locale}${path}`);
      await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
      await expect(page.locator("main h1")).toBeVisible();
      await expectAccessible(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${locale}${path}`).toBeLessThanOrEqual(0);
    }
  }

  if (test.info().project.name === "mobile-390") {
    await page.goto("/en/app");
    await page.getByTestId("nav-more").click();
    const sheet = page.getByRole("dialog", { name: en.Nav.more });
    await sheet.getByRole("link", { name: en.Nav.serviceRequests }).click();
    await expect(page).toHaveURL(/\/en\/app\/service-requests$/);
    await expect(page.getByRole("heading", { level: 1, name: R.title })).toBeVisible();
  }
});
