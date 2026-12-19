import { Blend, Contrast, LayoutGrid, Monitor, Moon, MoonStar, Shapes, Sparkles, Sun, type LucideIcon } from "lucide-react";

/**
 * The lightings a user can pick (G2, owner 2026-12-05: more than light and dark). Each is a class next-themes sets on
 * <html>; "dim" is a softer dark and also turns on the `dark:` utilities (globals.css custom variant), "contrast" is a
 * high-contrast light look for bright rooms and weaker eyes. "system" follows the device.
 */
export const LIGHTINGS = [
  { value: "light", icon: Sun },
  { value: "dark", icon: Moon },
  { value: "dim", icon: MoonStar },
  { value: "contrast", icon: Contrast },
  { value: "system", icon: Monitor },
] as const satisfies readonly { value: string; icon: LucideIcon }[];

export type LightingName = (typeof LIGHTINGS)[number]["value"];

/** The classes next-themes may set, in the order the provider lists them ("system" resolves to light or dark). */
export const LIGHTING_CLASSES = ["light", "dark", "dim", "contrast"];

/** True when the resolved lighting is one of the dark ones. */
export function isDark(resolved: string | undefined) {
  return resolved === "dark" || resolved === "dim";
}

/**
 * The themes (G28, owner 2026-12-16: a choice apart from the lighting, up to four). Each is the data-theme on <html>
 * that globals.css styles in every lighting but high contrast, which looks the same in all of them; the first is the
 * default and needs no attribute. Owner 2026-12-18: each one a distinct, modern design language (Fluent, Glass,
 * Material, Graphite), checked by the fingerprint test in e2e/themes.spec.ts.
 */
export const THEMES = [
  { value: "fluent", icon: LayoutGrid },
  { value: "glass", icon: Sparkles },
  { value: "material", icon: Shapes },
  { value: "graphite", icon: Blend },
] as const satisfies readonly { value: string; icon: LucideIcon }[];

export type ThemeName = (typeof THEMES)[number]["value"];

export const THEME_KEY = "orvion.theme";
