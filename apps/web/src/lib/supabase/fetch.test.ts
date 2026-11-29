import { describe, expect, it } from "vitest";
import { withTimeout } from "./fetch";

/** A server that never answers: the promise settles only when the request's signal aborts, as real fetch does. */
const stalled: typeof fetch = (_input, init) =>
  new Promise((_resolve, reject) => init?.signal?.addEventListener("abort", () => reject(init.signal?.reason)));

describe("withTimeout", () => {
  it("ends a stalled call with an AbortError, which postgrest-js does not retry", async () => {
    const started = performance.now();
    const error = await withTimeout(50, stalled)("http://x").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(DOMException);
    expect((error as DOMException).name).toBe("AbortError");
    expect(performance.now() - started).toBeLessThan(2000);
  });

  it("still honours the caller's own signal", async () => {
    const caller = new AbortController();
    const pending = withTimeout(10_000, stalled)("http://x", { signal: caller.signal }).catch((e: unknown) => e);
    caller.abort(new Error("caller gave up"));
    expect(((await pending) as Error).message).toBe("caller gave up");
  });

  it("passes other failures through unchanged", async () => {
    const refused: typeof fetch = () => Promise.reject(new TypeError("fetch failed"));
    await expect(withTimeout(10_000, refused)("http://x")).rejects.toThrow(TypeError);
  });

  it("returns the response when the call answers in time", async () => {
    const ok: typeof fetch = () => Promise.resolve(new Response("ok"));
    expect(await (await withTimeout(10_000, ok)("http://x")).text()).toBe("ok");
  });
});
