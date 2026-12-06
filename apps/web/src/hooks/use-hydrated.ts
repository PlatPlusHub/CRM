import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * False on the server and in the first client render, true once React has hydrated. A form whose result is drawn by
 * React (useActionState) keeps its submit disabled until then: a submit before hydration posts without JavaScript,
 * and the reply (a QR code, an error) would never be shown (MFA-PREHYDRATION-DECISION).
 */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
