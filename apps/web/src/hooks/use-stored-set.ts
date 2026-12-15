"use client";

import { useSyncExternalStore } from "react";

const EVENT = "orvion-stored-set";
/** This page view's copy of each set, so a change holds even when storage refuses it (private mode, quota). */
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

function parse(raw: string): readonly string[] {
  try {
    const value: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

/**
 * A set of ids kept on this device under one localStorage key: the menu groups a user closed (G3), the form and record
 * folds a user opened (G17). Read through useSyncExternalStore so the server and the first client render agree (the
 * empty set) and a change in another tab follows. When storage refuses (private mode, quota) the set still changes for
 * this page view.
 */
export function useStoredSet(key: string) {
  const read = () => {
    const held = memory.get(key);
    if (held !== undefined) return held;
    try {
      return window.localStorage.getItem(key) ?? "";
    } catch {
      return "";
    }
  };
  const ids = parse(useSyncExternalStore(subscribe, read, () => ""));
  const set = (id: string, member: boolean) => {
    if (ids.includes(id) === member) return;
    const next = JSON.stringify(member ? [...ids, id] : ids.filter((i) => i !== id));
    memory.set(key, next);
    try {
      window.localStorage.setItem(key, next);
    } catch {
      // Storage refused: the page view keeps the change through memory.
    }
    window.dispatchEvent(new Event(EVENT));
  };
  return { ids, set };
}
