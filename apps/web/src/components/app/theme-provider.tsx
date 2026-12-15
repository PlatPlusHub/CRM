"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import { THEME_CLASSES } from "./themes";

/**
 * Light, dark, dim, high contrast or the system's choice, kept in the browser (localStorage) and applied as a class on <html>
 * before the first paint, so a reload never flashes the other theme (next-themes).
 */
// The server copy of the theme script runs before paint; a copy rendered on the client never runs, so it is marked a
// data block and React does not warn about a script tag on a client navigation (THEME-SCRIPT-WARNING-DECISION).
const scriptProps = typeof window === "undefined" ? undefined : ({ type: "application/json" } as const);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="class" themes={THEME_CLASSES} defaultTheme="system" enableSystem disableTransitionOnChange scriptProps={scriptProps}>
      {children}
    </NextThemesProvider>
  );
}
