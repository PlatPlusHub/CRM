"use client";

import type { LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { useHydrated } from "@/hooks/use-hydrated";
import { useThemeName } from "@/hooks/use-theme-name";
import { LIGHTINGS, THEMES, type LightingName, type ThemeName } from "./themes";

/** The theme and the lighting, side by side with what each does; the same two choices as the top bar's look picker. */
export function AppearanceChoice() {
  const { theme: lighting, setTheme: setLighting } = useTheme();
  const [name, setName] = useThemeName();
  return (
    <div className="flex flex-col gap-5">
      <Choice kind="theme" options={THEMES} chosen={name} onChoose={setName} />
      <Choice kind="lighting" options={LIGHTINGS} chosen={lighting} onChoose={setLighting} />
    </div>
  );
}

/** One row of buttons. The stored choice is unknown on the server, so none is marked pressed until the page has hydrated. */
function Choice<Value extends ThemeName | LightingName>({
  kind,
  options,
  chosen,
  onChoose,
}: {
  kind: "theme" | "lighting";
  options: readonly { value: Value; icon: LucideIcon }[];
  chosen: string | undefined;
  onChoose: (value: Value) => void;
}) {
  const t = useTranslations("Appearance");
  const hydrated = useHydrated();
  return (
    <div role="group" aria-labelledby={`appearance-${kind}`} aria-describedby={`appearance-${kind}-hint`} className="flex flex-col gap-2">
      <p id={`appearance-${kind}`} className="text-sm font-medium">
        {t(kind)}
      </p>
      <div className="flex flex-wrap gap-2">
        {options.map(({ value, icon: Icon }) => {
          const pressed = hydrated && chosen === value;
          return (
            <Button
              key={value}
              type="button"
              size="sm"
              variant={pressed ? "default" : "outline"}
              aria-pressed={pressed}
              data-testid={`appearance-${value}`}
              onClick={() => onChoose(value)}
            >
              <Icon aria-hidden />
              {t(value as ThemeName | LightingName)}
            </Button>
          );
        })}
      </div>
      <p id={`appearance-${kind}-hint`} className="text-xs text-muted-foreground">
        {t(kind === "theme" ? "themeHint" : "lightingHint")}
      </p>
    </div>
  );
}
