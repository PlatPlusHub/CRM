"use client";

import { Palette } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useHydrated } from "@/hooks/use-hydrated";
import { useThemeName } from "@/hooks/use-theme-name";
import { LIGHTINGS, THEMES, type ThemeName } from "./themes";

/**
 * The look picker in the top bar, two choices in one menu: the theme, and the lighting it is shown in (G2, G28). The
 * menu stays open on a choice and the page beside it stays live, so looks can be compared. The stored choices are
 * unknown on the server, so no item is marked until the page has hydrated; the trigger's icon and label are fixed, so
 * the server and the first client render agree.
 */
export function ThemeToggle() {
  const { theme: lighting, setTheme: setLighting } = useTheme();
  const [name, setName] = useThemeName();
  const t = useTranslations("Appearance");
  const hydrated = useHydrated();
  const label = t("title");
  return (
    <DropdownMenu modal={false}>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="icon" aria-label={label} data-testid="theme-toggle">
              <Palette aria-hidden />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuRadioGroup aria-label={t("theme")} value={hydrated ? name : ""} onValueChange={(value) => setName(value as ThemeName)}>
          <DropdownMenuLabel aria-hidden>{t("theme")}</DropdownMenuLabel>
          {THEMES.map(({ value, icon: Icon }) => (
            <DropdownMenuRadioItem key={value} value={value} onSelect={keepOpen} data-testid={`theme-${value}`}>
              <Icon aria-hidden />
              {t(value)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup aria-label={t("lighting")} value={hydrated ? (lighting ?? "system") : ""} onValueChange={setLighting}>
          <DropdownMenuLabel aria-hidden>{t("lighting")}</DropdownMenuLabel>
          {LIGHTINGS.map(({ value, icon: Icon }) => (
            <DropdownMenuRadioItem key={value} value={value} onSelect={keepOpen} data-testid={`lighting-${value}`}>
              <Icon aria-hidden />
              {t(value)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const keepOpen = (event: Event) => event.preventDefault();
