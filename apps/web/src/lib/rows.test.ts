import { describe, expect, it } from "vitest";
import { everyRow, MOST_ROWS, PAGE_ROWS } from "./rows";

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
  it("reads past the API's row cap, one page at a time, each row once", async () => {
    const { asked, read } = view(2_500);
    const rows = await everyRow("figures", read);
    expect(rows).toHaveLength(2_500);
    expect(new Set(rows).size).toBe(2_500);
    expect(asked).toEqual([
      [0, 999],
      [1000, 1999],
      [2000, 2999],
    ]);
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
    let call = 0;
    const rows = await everyRow("figures", async (from) => {
      call += 1;
      if (call === 1) return { data: Array.from({ length: PAGE_ROWS }, (_, i) => from + i), count: 1_500, error: null };
      return { data: null, count: null, error: { code: "PGRST103" } };
    });
    expect(rows).toHaveLength(PAGE_ROWS);
  });
});
