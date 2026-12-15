import { Contrast, Monitor, Moon, MoonStar, Sun, type LucideIcon } from "lucide-react";

/**
 * The looks a user can pick (G2, owner 2026-12-05: more than light and dark). Each is a class next-themes sets on
 * <html>; "dim" is a softer dark and also turns on the `dark:` utilities (globals.css custom variant), "contrast" is a
 * high-contrast light look for bright rooms and weaker eyes. "system" follows the device.
 */
export const THEMES: readonly { value: "light" | "dark" | "dim" | "contrast" | "system"; icon: LucideIcon }[] = [
  { value: "light", icon: Sun },
  { value: "dark", icon: Moon },
  { value: "dim", icon: MoonStar },
  { value: "contrast", icon: Contrast },
  { value: "system", icon: Monitor },
];

/** The classes next-themes may set, in the order the provider lists them ("system" resolves to light or dark). */
export const THEME_CLASSES = ["light", "dark", "dim", "contrast"];

/** True when the resolved look is one of the dark ones. */
export function isDark(resolved: string | undefined) {
  return resolved === "dark" || resolved === "dim";
}
