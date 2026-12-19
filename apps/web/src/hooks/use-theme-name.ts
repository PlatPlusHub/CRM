"use client";

import { THEME_KEY, THEMES, type ThemeName } from "@/components/app/themes";
import { useStoredValue } from "./use-stored-value";

/** The theme kept on this device (components/app/themes.ts); an unknown or missing value is the default one. */
export function useThemeName() {
  const [stored, setStored] = useStoredValue(THEME_KEY);
  const name: ThemeName = THEMES.find(({ value }) => value === stored)?.value ?? THEMES[0].value;
  return [name, setStored as (name: ThemeName) => void] as const;
}
