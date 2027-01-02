import { describe, expect, it } from "vitest";
import { everyRow, MOST_ROWS, PAGE_ROWS, rowWith } from "./rows";

/** A view of `total` rows answered as PostgREST answers it: at most PAGE_ROWS a request, the exact count each time. */
function view(total: number) {
  const asked: [number, number][] = [];
  const read = async (from: number, to: number) => {
    asked.push([from, to]);
    if (from >= total && total > 0) return { data: null, count: null, error: { code: "PGRST103" } };
    const end = Math.min(to, from + PAGE_ROWS - 1, total - 1);
    return { data: Array.from({ length: Math.max(0, end - from + 1) }, (_, i) => from + i), count: total, error: null };
  };
  return { asked, read };
}

describe("everyRow", () => {
  it("reads past the API's row cap, one page at a time, each row once, and once more to be sure", async () => {
    const { asked, read } = view(2_500);
    const rows = await everyRow("figures", read);
    expect(rows).toHaveLength(2_500);
    expect(new Set(rows).size).toBe(2_500);
    expect(asked).toEqual([
      [0, 999],
      [1000, 1999],
      [2000, 2999],
      [0, 999],
      [1000, 1999],
      [2000, 2999],
    ]);
  });

  it("answers a single page in one request", async () => {
    const { asked, read } = view(PAGE_ROWS);
    expect(await everyRow("figures", read)).toHaveLength(PAGE_ROWS);
    expect(asked).toHaveLength(1);
  });

  /** 1,500 rows; before the request numbered `at`, one row is written at the front and the last one goes, so the count stays. */
  function shifting(at: (request: number) => boolean) {
    let request = 0;
    let first = 0;
    return async (from: number, to: number) => {
      request += 1;
      if (at(request)) first -= 1;
      const start = first;
      return { data: Array.from({ length: Math.min(to, 1_499) - from + 1 }, (_, i) => start + from + i), count: 1_500, error: null };
    };
  }

  it("never answers rows of two moments when a row is written between two pages", async () => {
    const rows = await everyRow("figures", shifting((request) => request === 2));
    expect(new Set(rows).size).toBe(1_500);
    expect(rows).toEqual(Array.from({ length: 1_500 }, (_, i) => i - 1));
  });

  it("refuses rows that never stay the same", async () => {
    await expect(everyRow("figures", shifting(() => true))).rejects.toThrow("Could not read figures");
  });

  it("answers no rows for an empty view in one request", async () => {
    const { asked, read } = view(0);
    expect(await everyRow("figures", read)).toEqual([]);
    expect(asked).toHaveLength(1);
  });

  it("refuses more rows than it will sum, before reading them", async () => {
    const { asked, read } = view(MOST_ROWS + 1);
    await expect(everyRow("figures", read)).rejects.toThrow("Could not read figures");
    expect(asked).toHaveLength(1);
  });

  it("reads past that when the rows are shown, not summed", async () => {
    const rows = await everyRow("choices", view(MOST_ROWS + 1).read, Infinity);
    expect(rows).toHaveLength(MOST_ROWS + 1);
    expect(new Set(rows).size).toBe(MOST_ROWS + 1);
  });

  it("fails closed on an error or a missing count", async () => {
    await expect(everyRow("figures", async () => ({ data: null, count: null, error: { code: "42501" } }))).rejects.toThrow();
    await expect(everyRow("figures", async () => ({ data: [1], count: null, error: null }))).rejects.toThrow();
  });

  it("ends at a page past the end when rows went away between pages", async () => {
    const rows = await everyRow("figures", async (from) => {
      if (from === 0) return { data: Array.from({ length: PAGE_ROWS }, (_, i) => from + i), count: 1_500, error: null };
      return { data: null, count: null, error: { code: "PGRST103" } };
    });
    expect(rows).toHaveLength(PAGE_ROWS);
  });
});

describe("rowWith", () => {
  /** A refund paid 50 through B, corrected to 55 through A in one save before the read numbered `at` (0 is the first). */
  const refund = (at: number) => {
    let reads = 0;
    const now = () => (reads++ < at ? { updated_at: "1", amount: 50, account: "B" } : { updated_at: "2", amount: 55, account: "A" });
    return rowWith(
      async () => {
        const { updated_at, amount } = now();
        return { updated_at, amount };
      },
      async () => now().account,
    );
  };

  it("joins the two reads only when the row was not saved between them", async () => {
    expect(await refund(3)).toEqual({ row: { updated_at: "1", amount: 50 }, beside: "B" });
    expect(await refund(0)).toEqual({ row: { updated_at: "2", amount: 55 }, beside: "A" });
    for (const at of [1, 2]) expect(await refund(at), String(at)).toEqual({ row: { updated_at: "2", amount: 55 }, beside: null });
  });

  it("answers nothing for a row that is not there", async () => {
    expect(await rowWith(async () => null, async () => "A")).toBeNull();
  });
});
