"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import { useLayoutEffect } from "react";
import { useThemeName } from "@/hooks/use-theme-name";
import { useHydrated } from "@/hooks/use-hydrated";
import { LIGHTING_CLASSES, THEME_KEY, THEMES } from "./themes";

// The server copy of a theme script runs before paint; a copy rendered on the client never runs, so it is marked a
// data block and React does not warn about a script tag on a client navigation (THEME-SCRIPT-WARNING-DECISION).
const scriptProps = typeof window === "undefined" ? undefined : ({ type: "application/json" } as const);

const named = THEMES.slice(1).map(({ value }) => value);
const beforePaint = `try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(${JSON.stringify(named)}.includes(t))document.documentElement.dataset.theme=t}catch{}`;

/** Sets the stored theme on <html>: by script before the first paint, then on every change here or in another tab. */
function ThemeName() {
  const [name] = useThemeName();
  const hydrated = useHydrated();
  useLayoutEffect(() => {
    if (!hydrated) return;
    const { dataset } = document.documentElement;
    if (name === THEMES[0].value) delete dataset.theme;
    else dataset.theme = name;
  }, [name, hydrated]);
  return <script {...scriptProps} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: beforePaint }} />;
}

/**
 * The lighting (light, dark, dim, high contrast or the system's choice: a class from next-themes) and the theme
 * (data-theme), both kept in the browser and on <html> before the first paint, so a reload never flashes another look.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="class" themes={LIGHTING_CLASSES} defaultTheme="system" enableSystem disableTransitionOnChange scriptProps={scriptProps}>
      <ThemeName />
      {children}
    </NextThemesProvider>
  );
}
