"use client";

import { useSyncExternalStore } from "react";

const EVENT = "orvion-stored-value";
/** This page view's copy of each value, so a change holds even when storage refuses it (private mode, quota). */
const memory = new Map<string, string>();

function subscribe(onChange: () => void) {
  // Another tab wrote storage: its value replaces this page view's copy.
  const onStorage = (event: StorageEvent) => {
    if (event.key === null) memory.clear();
    else memory.delete(event.key);
    onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(EVENT, onChange);
  };
}

/**
 * A text kept on this device under one localStorage key. Read through useSyncExternalStore so the server and the first
 * client render agree (the empty text) and a change in another tab follows. When storage refuses (private mode, quota)
 * the value still changes for this page view.
 */
export function useStoredValue(key: string) {
  const read = () => {
    const held = memory.get(key);
    if (held !== undefined) return held;
    try {
      return window.localStorage.getItem(key) ?? "";
    } catch {
      return "";
    }
  };
  const value = useSyncExternalStore(subscribe, read, () => "");
  const setValue = (next: string) => {
    memory.set(key, next);
    try {
      window.localStorage.setItem(key, next);
    } catch {
      // Storage refused: the page view keeps the change through memory.
    }
    window.dispatchEvent(new Event(EVENT));
  };
  return [value, setValue] as const;
}
