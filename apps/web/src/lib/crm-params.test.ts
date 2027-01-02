import { describe, expect, it } from "vitest";
import ar from "../../messages/ar.json";
import en from "../../messages/en.json";
import {
  AGENDA_VIEWS,
  agendaPeriod,
  agendaView,
  BOOKING_ITEM_MOVES,
  BOOKING_MOVE_PERMISSION,
  BOOKING_MOVES,
  BOOKING_STATUSES,
  bookingStatus,
  businessDay,
  calendarMonth,
  chosenCurrency,
  salesPeriod,
  COMPLAINT_MOVES,
  COMPLAINT_STATUSES,
  complaintStatus,
  CONVERSATION_MOVE_PERMISSION,
  CONVERSATION_MOVES,
  CONVERSATION_STATUSES,
  conversationStatus,
  currentConsents,
  dayStart,
  debtTotals,
  DOCUMENT_TARGETS,
  documentTarget,
  documentView,
  ilikeAny,
  isStatementParty,
  inAgendaView,
  isPastDue,
  isUuid,
  marginGroup,
  monthStart,
  pageNumber,
  pageRange,
  priorityFilter,
  searchTerm,
  SERVICE_REQUEST_MOVES,
  SERVICE_REQUEST_STATUSES,
  serviceRequestStatus,
  SORTS,
  sortOf,
  sortQuery,
  statusView,
  taskGroup,
  taskView,
  TYPES_BY_TARGET,
  zonedDay,
  zonedLocalToIso,
} from "./crm-params";

describe("searchTerm", () => {
  it("keeps names, Arabic, phones and emails", () => {
    expect(searchTerm("  Mona   El-Sayed ")).toBe("Mona El-Sayed");
    expect(searchTerm("هالة")).toBe("هالة");
    expect(searchTerm("+20100")).toBe("+20100");
    expect(searchTerm("mona.elsayed@example.com")).toBe("mona.elsayed@example.com");
  });

  it("removes every character that could leave the quoted ilike operand", () => {
    const hostile = 'x",id.eq.1),or(full_name.ilike.*\\%:';
    const term = searchTerm(hostile);
    expect(term).not.toMatch(/[,()*%\\:"]/);
    expect(term).toBe("x id.eq.1 or full_name.ilike.");
    expect(ilikeAny(["full_name"], term)).toBe('full_name.ilike."*x id.eq.1 or full\\\\_name.ilike.*"');
  });

  it("sends an underscore as a literal, not ILIKE's one-character wildcard", () => {
    expect(ilikeAny(["full_name"], searchTerm("a_b"))).toBe('full_name.ilike."*a\\\\_b*"');
  });

  it("takes the first value, bounds the length and treats a missing value as empty", () => {
    expect(searchTerm(["a", "b"])).toBe("a");
    expect(searchTerm("x".repeat(200))).toHaveLength(80);
    expect(searchTerm(undefined)).toBe("");
  });
});

describe("filters", () => {
  it("accepts only known lead views and priorities", () => {
    expect(statusView(undefined)).toBe("open");
    expect(statusView("closed")).toBe("closed");
    expect(statusView("qualified")).toBe("qualified");
    expect(statusView("drop table")).toBe("open");
    expect(priorityFilter("urgent")).toBe("urgent");
    expect(priorityFilter("x")).toBeNull();
  });

  it("bounds the page number", () => {
    expect(pageNumber("3")).toBe(3);
    for (const bad of ["0", "-1", "1.5", "abc", "1001", undefined]) expect(pageNumber(bad)).toBe(1);
    expect(pageRange(2)).toEqual({ from: 20, to: 39 });
  });

  it("recognises only UUIDs as record ids", () => {
    expect(isUuid("fe1a0000-0000-0000-0000-0000000000d2")).toBe(true);
    expect(isUuid("1 or 1=1")).toBe(false);
    expect(isUuid("fe1a0000-0000-0000-0000-0000000000d2,or(id.neq.0)")).toBe(false);
    expect(isUuid("x fe1a0000-0000-0000-0000-0000000000d2")).toBe(false);
  });
});

describe("sorts", () => {
  it("reads a known order and turns anything else into the list's default", () => {
    expect(sortOf("customers", "recent")).toBe("recent");
    expect(sortOf("customers", "value")).toBe("name");
    expect(sortOf("leads", undefined)).toBe("follow_up");
    expect(sortOf("quotations", ["value", "newest"])).toBe("value");
    expect(sortOf("bookings", "travel; drop table")).toBe("newest");
    expect(sortOf("suppliers", "")).toBe("name");
    expect(sortOf("conversations", "oldest")).toBe("updated");
    expect(sortOf("complaints", "updated")).toBe("updated");
  });

  it("leaves the default out of a link and keeps every other order", () => {
    for (const list of Object.keys(SORTS) as (keyof typeof SORTS)[]) {
      const [first, ...rest] = SORTS[list];
      expect(sortQuery(list, first as never)).toBeUndefined();
      for (const other of rest) expect(sortQuery(list, other as never)).toBe(other);
    }
  });
});

describe("currentConsents", () => {
  it("keeps the latest row per purpose and channel", () => {
    const rows = [
      { purpose_code: "ad_user_data", channel_code: "whatsapp", consent_status_code: "denied", seq: 1 },
      { purpose_code: "ad_user_data", channel_code: "whatsapp", consent_status_code: "granted", seq: 3 },
      { purpose_code: "ad_user_data", channel_code: "email", consent_status_code: "denied", seq: 2 },
    ];
    expect(currentConsents(rows).map((r) => `${r.channel_code}:${r.consent_status_code}`)).toEqual(["email:denied", "whatsapp:granted"]);
  });
});

describe("messages", () => {
  const keys = (value: unknown, prefix = ""): string[] =>
    typeof value === "object" && value
      ? Object.entries(value).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k))
      : [prefix];

  it("Arabic and English carry the same keys", () => {
    expect(keys(ar).sort()).toEqual(keys(en).sort());
  });
});

describe("monthStart", () => {
  const at = (iso: string, zone?: string) => monthStart(new Date(iso), zone).toISOString();
  it("starts the month at Cairo midnight, winter (UTC+2) and summer (UTC+3)", () => {
    expect(at("2026-11-30T12:00:00Z")).toBe("2026-10-31T22:00:00.000Z");
    expect(at("2026-07-15T09:00:00Z")).toBe("2026-06-30T21:00:00.000Z");
    expect(at("2026-05-20T09:00:00Z")).toBe("2026-04-30T21:00:00.000Z");
  });
  it("follows the Cairo calendar, not the UTC one, near midnight", () => {
    expect(at("2026-11-30T22:30:00Z")).toBe("2026-11-30T22:00:00.000Z");
    expect(at("2026-11-30T21:59:00Z")).toBe("2026-10-31T22:00:00.000Z");
  });
  it("takes another zone", () => {
    expect(at("2026-11-30T12:00:00Z", "UTC")).toBe("2026-11-01T00:00:00.000Z");
  });
});

describe("dayStart", () => {
  const at = (iso: string, add = 0) => dayStart(new Date(iso), add).toISOString();
  it("starts today, tomorrow and next week at Cairo midnight", () => {
    expect(at("2026-11-30T12:00:00Z")).toBe("2026-11-29T22:00:00.000Z");
    expect(at("2026-11-30T12:00:00Z", 1)).toBe("2026-11-30T22:00:00.000Z");
    expect(at("2026-11-30T23:30:00Z")).toBe("2026-11-30T22:00:00.000Z");
    expect(at("2026-12-30T12:00:00Z", 7)).toBe("2027-01-05T22:00:00.000Z");
  });
});

describe("zonedLocalToIso", () => {
  it("reads a datetime-local value as Cairo wall-clock time, winter and summer", () => {
    expect(zonedLocalToIso("2026-12-01T09:30")).toBe("2026-12-01T07:30:00.000Z");
    expect(zonedLocalToIso("2026-07-01T09:30")).toBe("2026-07-01T06:30:00.000Z");
    expect(zonedLocalToIso("2026-12-01T09:30", "UTC")).toBe("2026-12-01T09:30:00.000Z");
  });
  it("refuses what is not a real date and time", () => {
    for (const bad of ["", "2026-02-30T09:00", "2026-13-01T09:00", "2026-12-01T24:00", "2026-12-01T09:60", "1999-12-01T09:00", "2026-12-01 09:00", "2026-12-01T09:00:00", "2026-12-01T09:00Z"]) {
      expect(zonedLocalToIso(bad), bad).toBeNull();
    }
  });
  it("refuses the hour the Cairo clocks skip in spring, and takes the hours around it", () => {
    expect(zonedLocalToIso("2026-04-23T23:59")).toBe("2026-04-23T21:59:00.000Z");
    expect(zonedLocalToIso("2026-04-24T00:00")).toBeNull();
    expect(zonedLocalToIso("2026-04-24T00:59")).toBeNull();
    expect(zonedLocalToIso("2026-04-24T01:00")).toBe("2026-04-23T22:00:00.000Z");
    expect(zonedLocalToIso("2026-10-29T23:30")).not.toBeNull();
    expect(zonedLocalToIso("2026-10-30T00:00")).toBe("2026-10-29T22:00:00.000Z");
  });
});

describe("calendarMonth", () => {
  const now = new Date("2026-12-05T10:00:00Z");

  it("reads a month as Cairo instants, plain dates, neighbours and the blank days before a Saturday week", () => {
    expect(calendarMonth("2025-12", now)).toEqual({
      key: "2025-12",
      days: 31,
      from: "2025-11-30T22:00:00.000Z",
      to: "2025-12-31T22:00:00.000Z",
      firstDate: "2025-12-01",
      lastDate: "2025-12-31",
      prev: "2025-11",
      next: "2026-01",
      lead: 2,
    });
    // Summer time: Cairo is UTC+3 in July; the 1st is a Wednesday.
    expect(calendarMonth("2026-07", now)).toMatchObject({ from: "2026-06-30T21:00:00.000Z", to: "2026-07-31T21:00:00.000Z", lead: 4 });
    expect(calendarMonth("2024-02", now)).toMatchObject({ days: 29, lastDate: "2024-02-29" });
    expect(calendarMonth(["2027-05", "2026-01"], now)).toMatchObject({ key: "2027-05", lead: 0 });
  });

  it("stops its neighbours at the range and falls back to the current Cairo month on anything else", () => {
    expect(calendarMonth("2000-01", now)).toMatchObject({ prev: null, next: "2000-02" });
    expect(calendarMonth("2100-12", now)).toMatchObject({ prev: "2100-11", next: null });
    for (const bad of [undefined, "", "2026-13", "2026-00", "1999-12", "2101-01", "2026-1", "2026-12-01", "x"]) {
      expect(calendarMonth(bad, now).key, String(bad)).toBe("2026-12");
    }
    // 23:00 UTC on 30 November is already 1 December in Cairo.
    expect(calendarMonth(undefined, new Date("2026-11-30T23:00:00Z")).key).toBe("2026-12");
  });
});

describe("zonedDay", () => {
  it("gives the Cairo date of an instant and passes a plain date through", () => {
    expect(zonedDay("2026-12-01")).toBe("2026-12-01");
    expect(zonedDay("2026-11-30T22:30:00Z")).toBe("2026-12-01");
    expect(zonedDay("2026-11-30T21:59:59Z")).toBe("2026-11-30");
    expect(zonedDay("2025-12-31T23:59:59Z", "UTC")).toBe("2025-12-31");
  });
});

describe("tasks", () => {
  const now = new Date("2026-11-30T12:00:00Z"); // 14:00 in Cairo
  const group = (due: string | null, status = "open") => taskGroup(due, status, now);
  it("groups an open task by its Cairo due day", () => {
    expect(group("2026-11-29T21:59:00Z")).toBe("overdue");
    expect(group("2026-11-29T22:00:00Z")).toBe("today");
    expect(group("2026-11-30T21:59:00Z")).toBe("today");
    expect(group("2026-11-30T22:00:00Z")).toBe("tomorrow");
    expect(group("2026-12-01T22:00:00Z")).toBe("week");
    expect(group("2026-12-06T21:59:00Z")).toBe("week");
    expect(group("2026-12-06T22:00:00Z")).toBe("later");
    expect(group(null)).toBe("none");
    expect(group("not a date")).toBe("none");
  });
  it("puts a task the database marked overdue with the overdue ones", () => {
    expect(group("2026-12-20T10:00:00Z", "overdue")).toBe("overdue");
    expect(group(null, "overdue")).toBe("overdue");
  });
  it("reads only a known view", () => {
    expect(taskView("all")).toBe("all");
    expect(taskView(["done", "all"])).toBe("done");
    expect(taskView("everyone")).toBe("mine");
    expect(taskView(undefined)).toBe("mine");
  });
});

describe("bookings", () => {
  it("names a permission for every booking move, and only for listed moves", () => {
    const listed = Object.entries(BOOKING_MOVES).flatMap(([from, tos]) => tos.map((to) => `${from}>${to}`));
    expect(Object.keys(BOOKING_MOVE_PERMISSION).sort()).toEqual(listed.sort());
  });
  it("moves only between known statuses, and none leaves cancelled or completed", () => {
    const known = new Set<string>(BOOKING_STATUSES);
    for (const [from, tos] of Object.entries(BOOKING_MOVES)) for (const to of [from, ...tos]) expect(known.has(to)).toBe(true);
    expect(BOOKING_MOVES.cancelled).toBeUndefined();
    expect(BOOKING_MOVES.completed).toBeUndefined();
    expect(BOOKING_ITEM_MOVES.completed).toBeUndefined();
  });
  it("reads a status filter and drops anything else", () => {
    expect(bookingStatus("issued")).toBe("issued");
    expect(bookingStatus("Issued")).toBeNull();
    expect(bookingStatus(undefined)).toBeNull();
  });
});

describe("documents", () => {
  it("reads the expiry window and the upload target, and falls back to all / null", () => {
    expect(documentView("30")).toBe("30");
    expect(documentView("45")).toBe("all");
    expect(documentView(undefined)).toBe("all");
    expect(documentTarget("booking_item")).toBe("booking_item");
    expect(documentTarget("invoice")).toBeNull();
    expect(documentTarget(["passenger", "supplier"])).toBe("passenger");
  });
  it("keeps passports on travellers and tickets, visas and vouchers on booking lines, as upload_document does", () => {
    for (const target of DOCUMENT_TARGETS) {
      const types = TYPES_BY_TARGET[target];
      expect(types.includes("passport")).toBe(target === "passenger");
      for (const t of ["ticket", "visa", "hotel_voucher"]) expect(types.includes(t)).toBe(target === "booking_item");
      expect(types).toContain("other");
    }
  });
});

describe("service desk", () => {
  const desks = [
    ["serviceRequestStatus", SERVICE_REQUEST_MOVES, SERVICE_REQUEST_STATUSES],
    ["complaintStatus", COMPLAINT_MOVES, COMPLAINT_STATUSES],
    ["conversationStatus", CONVERSATION_MOVES, CONVERSATION_STATUSES],
  ] as const;

  it("moves only between known statuses, and every status is labelled in both languages", () => {
    for (const [group, moves, statuses] of desks) {
      const known = new Set<string>(statuses);
      for (const [from, tos] of Object.entries(moves)) for (const to of [from, ...tos]) expect(known.has(to), `${group} ${to}`).toBe(true);
      for (const status of statuses) {
        expect((en.Crm[group] as Record<string, string>)[status], `${group}.${status}`).toBeTruthy();
        expect((ar.Crm[group] as Record<string, string>)[status], `${group}.${status}`).toBeTruthy();
      }
    }
  });

  it("names a permission for every conversation move, and only for listed moves", () => {
    const listed = Object.entries(CONVERSATION_MOVES).flatMap(([from, tos]) => tos.map((to) => `${from}>${to}`));
    expect(Object.keys(CONVERSATION_MOVE_PERMISSION).sort()).toEqual(listed.sort());
    // Escalation is its own key: an employee can work a conversation but not escalate it.
    expect(CONVERSATION_MOVE_PERMISSION["assigned>escalated"]).toBe("ESCALATE_CONVERSATION");
  });

  it("reads a status filter and drops anything else", () => {
    expect(serviceRequestStatus("awaiting_supplier")).toBe("awaiting_supplier");
    expect(serviceRequestStatus("new")).toBeNull();
    expect(complaintStatus("new")).toBe("new");
    expect(complaintStatus("requested")).toBeNull();
    expect(conversationStatus("escalated")).toBe("escalated");
    expect(conversationStatus(["closed", "open"])).toBe("closed");
    expect(conversationStatus("Closed")).toBeNull();
  });
});

describe("salesPeriod", () => {
  const now = new Date("2026-12-05T10:00:00Z");

  it("reads a custom Cairo period with its last day included", () => {
    expect(salesPeriod({ from: "2026-07-01", to: "2026-07-31" }, now)).toEqual({
      month: null,
      firstDate: "2026-07-01",
      lastDate: "2026-07-31",
      from: "2026-06-30T21:00:00.000Z",
      to: "2026-07-31T21:00:00.000Z",
      prev: null,
      next: null,
      refused: false,
    });
    expect(salesPeriod({ from: "2026-12-05", to: "2026-12-05" }, now)).toMatchObject({ from: "2026-12-04T22:00:00.000Z", to: "2026-12-05T22:00:00.000Z" });
    // A leap year is 366 days and still one period.
    expect(salesPeriod({ from: "2024-01-01", to: "2024-12-31" }, now)).toMatchObject({ month: null, refused: false });
    // A custom period wins over a month in the same address.
    expect(salesPeriod({ month: "2026-01", from: "2026-03-01", to: "2026-03-02" }, now)).toMatchObject({ month: null, firstDate: "2026-03-01" });
  });

  it("falls back to the month, and says so, for a period that is not valid", () => {
    for (const [from, to] of [
      ["2026-03-02", "2026-03-01"],
      ["2025-01-01", "2026-01-02"],
      ["2026-02-30", "2026-03-01"],
      ["1999-12-31", "2000-01-01"],
      ["2026-03-01", ""],
      ["", "2026-03-01"],
      ["2026-3-1", "2026-03-02"],
    ]) {
      expect(salesPeriod({ from, to }, now), `${from}..${to}`).toMatchObject({ month: "2026-12", refused: true });
    }
    expect(salesPeriod({ month: "2026-07" }, now)).toMatchObject({ month: "2026-07", from: "2026-06-30T21:00:00.000Z", prev: "2026-06", next: "2026-08", refused: false });
    expect(salesPeriod({}, new Date("2025-12-05T10:00:00Z"))).toMatchObject({ month: "2025-12", firstDate: "2025-12-01", lastDate: "2025-12-31", refused: false });
  });
});

describe("businessDay", () => {
  // 23:30 UTC on 21 December is already 22 December in Cairo.
  const now = new Date("2025-12-21T23:30:00Z");
  it("is today in Cairo until a real day is asked for", () => {
    expect(businessDay(undefined, now)).toEqual({ date: "2025-12-22", prev: "2025-12-21", next: "2025-12-23", refused: false });
    expect(businessDay("2024-02-29", now)).toEqual({ date: "2024-02-29", prev: "2024-02-28", next: "2024-03-01", refused: false });
  });
  it("says so when the asked day is not one, and stops at the ends of the calendar", () => {
    for (const bad of ["2025-02-30", "2025-1-1", "x", "1999-12-31"]) expect(businessDay(bad, now), bad).toMatchObject({ date: "2025-12-22", refused: true });
    expect(businessDay("2000-01-01", now)).toMatchObject({ date: "2000-01-01", prev: null });
    expect(businessDay("2100-12-31", now)).toMatchObject({ date: "2100-12-31", next: null });
  });
});

describe("statements and margins", () => {
  it("takes only the groupings, parties and currencies there are", () => {
    expect([marginGroup("seller"), marginGroup("branch"), marginGroup(undefined)]).toEqual(["seller", "booking", "booking"]);
    expect([isStatementParty("customer"), isStatementParty("supplier"), isStatementParty("employee")]).toEqual([true, true, false]);
    expect([chosenCurrency("USD", ["EGP", "USD"]), chosenCurrency("SAR", ["EGP", "USD"]), chosenCurrency("USD", [])]).toEqual(["USD", "EGP", null]);
  });
});

describe("the agenda", () => {
  const now = new Date("2025-12-21T23:30:00Z"); // already the 22nd in Cairo
  it("starts today in Cairo for a week", () =>
    expect(agendaPeriod({}, now)).toEqual({ day: "2025-12-22", days: 7, until: "2025-12-28", prev: "2025-12-15", next: "2025-12-29", refused: false }));
  it("moves by its own length, across a year", () =>
    expect(agendaPeriod({ day: "2025-12-20", days: "30" }, now)).toMatchObject({ until: "2026-01-18", prev: "2025-11-20", next: "2026-01-19" }));
  it("says so when the day is not a date, and ignores a length it does not offer", () =>
    expect(agendaPeriod({ day: "2025-02-30", days: "400" }, now)).toMatchObject({ day: "2025-12-22", days: 7, refused: true }));
  it("falls back to every entry for an unknown view", () => {
    expect(agendaView("money")).toBe("money");
    expect(agendaView("toString")).toBe("all");
    expect(agendaView(undefined)).toBe("all");
  });
  it("shows a trip in the checklist only while a check is open", () => {
    expect(inAgendaView("checklist", { kind: "booking_start", open_checks: 2 })).toBe(true);
    expect(inAgendaView("checklist", { kind: "booking_start", open_checks: 0 })).toBe(false);
    expect(inAgendaView("checklist", { kind: "booking_start", open_checks: null })).toBe(false);
    expect(inAgendaView("travel", { kind: "booking_start", open_checks: 0 })).toBe(true);
  });
  it("puts every kind of staff_agenda in one view besides all", () => {
    for (const kind of Object.keys(en.Agenda.kind)) {
      const views = AGENDA_VIEWS.filter((v) => v !== "all" && v !== "checklist" && inAgendaView(v, { kind, open_checks: 1 }));
      expect(views, kind).toHaveLength(1);
      expect(inAgendaView("all", { kind, open_checks: null })).toBe(true);
    }
  });
});

describe("isPastDue", () => {
  const now = new Date("2025-12-21T23:00:00Z"); // already 22 December in Cairo
  it("marks an unpaid invoice the day after its due day, in Cairo time", () => {
    expect(isPastDue({ status_code: "issued", due_date: "2025-12-21" }, now)).toBe(true);
    expect(isPastDue({ status_code: "partially_paid", due_date: "2025-12-22" }, now)).toBe(false);
  });
  it("leaves out paid, draft and voided invoices, those without a due day, and those already recorded overdue", () => {
    for (const status_code of ["paid", "draft", "voided", "overdue"]) expect(isPastDue({ status_code, due_date: "2025-01-01" }, now), status_code).toBe(false);
    expect(isPastDue({ status_code: "issued", due_date: null }, now)).toBe(false);
  });
});

describe("the totals under the age of debt", () => {
  const none = { not_late: 0, late_1_30: 0, late_31_60: 0, late_61_90: 0, late_over_90: 0, other_amount: 0, outstanding_balance: 0 };
  it("adds each currency apart, to the cent, and never mixes pounds with riyals", () => {
    const cents = Array.from({ length: 10 }, () => ({ ...none, currency_code: "EGP", late_1_30: 0.1, outstanding_balance: 0.1 }));
    expect(
      debtTotals([
        { ...none, currency_code: "SAR", late_over_90: 70, outstanding_balance: 70 },
        ...cents,
        { ...none, currency_code: "EGP", not_late: 20.55, other_amount: -5.5, outstanding_balance: 15.05 },
      ]),
    ).toEqual([
      { ...none, currency_code: "EGP", not_late: 20.55, late_1_30: 1, other_amount: -5.5, outstanding_balance: 16.05 },
      { ...none, currency_code: "SAR", late_over_90: 70, outstanding_balance: 70 },
    ]);
  });
  it("keeps the third decimal of a currency that has one", () => {
    const fils = { ...none, currency_code: "KWD", not_late: 0.005, outstanding_balance: 0.005 };
    expect(debtTotals([fils, fils, fils])).toEqual([{ ...none, currency_code: "KWD", not_late: 0.015, outstanding_balance: 0.015 }]);
  });
  it("has no total when nobody owes anything", () => {
    expect(debtTotals([])).toEqual([]);
  });
});
