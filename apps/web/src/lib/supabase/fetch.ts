/**
 * fetch for every Supabase client: a call gives up after `ms`, so a stalled API or Auth server ends in the error page
 * (or, in the proxy, an unrefreshed session) instead of holding the request open. A caller's own signal still applies.
 * postgrest-js retries a failed GET three more times unless the failure is an abort, which would make one stalled read
 * take 47 s; a call that stalled for the whole timeout is not worth repeating, so the timeout is reported as an abort.
 * Unit-tested in fetch.test.ts.
 */
export function withTimeout(ms: number, base: typeof fetch = fetch): typeof fetch {
  return async (input, init) => {
    const timeout = AbortSignal.timeout(ms);
    try {
      return await base(input, { ...init, signal: init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout });
    } catch (error) {
      if (timeout.aborted) throw new DOMException(`Supabase call timed out after ${ms} ms`, "AbortError");
      throw error;
    }
  };
}

export const timedFetch = withTimeout(10_000);
