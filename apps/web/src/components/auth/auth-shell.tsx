import type { ReactNode } from "react";
import { Backdrop, Brand } from "@/components/app/brand";
import { LocaleSwitch } from "@/components/app/locale-switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/** The centred card every authentication step uses, under a bar with the product's name and the language switch. */
export function AuthShell({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <main className="relative flex min-h-dvh flex-col bg-muted/40">
      <Backdrop />
      <div className="relative flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Brand />
        <LocaleSwitch />
      </div>
      <div className="relative flex flex-1 items-center justify-center px-4 pt-6 pb-16">
        <Card className="w-full max-w-sm rounded-2xl shadow-lg">
          <CardHeader>
            <CardTitle>
              <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
            </CardTitle>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
          <CardContent>{children}</CardContent>
        </Card>
      </div>
    </main>
  );
}
