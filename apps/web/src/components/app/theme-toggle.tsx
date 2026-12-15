"use client";

import { Palette } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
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
import { THEMES } from "./themes";

const subscribe = () => () => {};

/**
 * The look picker in the top bar: light, dark, dim, high contrast or the device's own choice (G2). The stored choice is
 * unknown on the server, so no item is marked until the page has hydrated; the trigger's icon and label are fixed, so the
 * server and the first client render agree.
 */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const shell = useTranslations("Shell");
  const t = useTranslations("Appearance");
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const label = shell("theme");
  return (
    <DropdownMenu>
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
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuLabel>{t("title")}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={hydrated ? (theme ?? "system") : ""} onValueChange={setTheme}>
          {THEMES.map(({ value, icon: Icon }) => (
            <DropdownMenuRadioItem key={value} value={value} data-testid={`theme-${value}`}>
              <Icon aria-hidden />
              {t(value)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
