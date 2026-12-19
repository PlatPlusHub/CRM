"use client";

import { useStoredValue } from "./use-stored-value";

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
 * folds a user opened (G17).
 */
export function useStoredSet(key: string) {
  const [raw, setRaw] = useStoredValue(key);
  const ids = parse(raw);
  const set = (id: string, member: boolean) => {
    if (ids.includes(id) === member) return;
    setRaw(JSON.stringify(member ? [...ids, id] : ids.filter((i) => i !== id)));
  };
  return { ids, set };
}
