"use client";

import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { THEMES } from "./themes";


const subscribe = () => () => {};

/**
 * Light, dark, dim, high contrast or the device's own choice, stored by next-themes in this browser. The stored choice is unknown on the
 * server, so no button is marked pressed until the page has hydrated.
 */
export function AppearanceChoice() {
  const t = useTranslations("Appearance");
  const { theme, setTheme } = useTheme();
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={t("title")}>
      {THEMES.map(({ value, icon: Icon }) => {
        const pressed = hydrated && theme === value;
        return (
          <Button
            key={value}
            type="button"
            size="sm"
            variant={pressed ? "default" : "outline"}
            aria-pressed={pressed}
            data-testid={`appearance-${value}`}
            onClick={() => setTheme(value)}
          >
            <Icon aria-hidden />
            {t(value)}
          </Button>
        );
      })}
    </div>
  );
}
