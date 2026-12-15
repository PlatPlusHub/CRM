import { describe, expect, it } from "vitest";
import { dailySeries, totalsBy, utcDays } from "./charts";

type Row = { code: string | null; n: number };
const code = (r: Row) => r.code;
const n = (r: Row) => r.n;

describe("totalsBy", () => {
  it("sums each code across owners and branches, in the given order, leaving out zeros and unknown codes", () => {
    const rows: Row[] = [
      { code: "qualified", n: 2 },
      { code: "new", n: 3 },
      { code: "qualified", n: 1 },
      { code: "won", n: 9 },
      { code: "contacted", n: 0 },
      { code: null, n: 4 },
    ];
    expect(totalsBy(["new", "contacted", "qualified"], rows, code, n)).toEqual([
      { code: "new", value: 3 },
      { code: "qualified", value: 3 },
    ]);
  });

  it("answers no bars for no rows", () => {
    expect(totalsBy(["new"], [], code, n)).toEqual([]);
  });
});

describe("utcDays", () => {
  it("lists the days ending on today's UTC day, oldest first, across a month and a year end", () => {
    expect(utcDays(new Date("2026-01-02T23:30:00Z"), 4)).toEqual(["2025-12-30", "2025-12-31", "2026-01-01", "2026-01-02"]);
  });

  it("takes the UTC day, not the Cairo one, for an instant just after Cairo midnight", () => {
    // 00:30 on 1 March in Cairo (UTC+2) is still 28 February in UTC: the view's activity_date is the UTC day.
    expect(utcDays(new Date("2026-02-28T22:30:00Z"), 1)).toEqual(["2026-02-28"]);
  });

  it("covers 30 distinct days", () => {
    const days = utcDays(new Date("2026-12-05T10:00:00Z"), 30);
    expect(days).toHaveLength(30);
    expect(new Set(days).size).toBe(30);
    expect(days[0]).toBe("2026-11-06");
    expect(days[29]).toBe("2026-12-05");
  });
});

describe("dailySeries", () => {
  it("sums each day and keeps quiet days at zero, ignoring days outside the window", () => {
    const rows: Row[] = [
      { code: "2026-12-04", n: 2 },
      { code: "2026-12-04", n: 1 },
      { code: "2026-11-01", n: 7 },
      { code: null, n: 5 },
    ];
    expect(dailySeries(["2026-12-03", "2026-12-04", "2026-12-05"], rows, code, n)).toEqual([
      { code: "2026-12-03", value: 0 },
      { code: "2026-12-04", value: 3 },
      { code: "2026-12-05", value: 0 },
    ]);
  });
});
