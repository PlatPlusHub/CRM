"use client";

import { MessageCircle } from "lucide-react";
import { Fragment } from "react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export type WhatsAppGroup = { language: string; label: string; items: { key: string; label: string; href: string }[] };

/** The saved texts of each language as links that open WhatsApp in a new tab with the text written, never sent. */
export function WhatsAppMenu({ label, groups }: { label: string; groups: WhatsAppGroup[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" data-print="hide" data-testid="whatsapp">
          <MessageCircle aria-hidden />
          {label}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-w-72 min-w-56">
        {groups.map((group, i) => (
          <Fragment key={group.language}>
            {i > 0 ? <DropdownMenuSeparator /> : null}
            <DropdownMenuLabel>{group.label}</DropdownMenuLabel>
            {group.items.map((item) => (
              <DropdownMenuItem key={item.key} asChild>
                <a href={item.href} target="_blank" rel="noopener noreferrer">
                  {item.label}
                </a>
              </DropdownMenuItem>
            ))}
          </Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
