"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Opens the browser's print dialog; the print styles (globals.css) drop the app's sidebar, header and controls. */
export function PrintButton({ label }: { label: string }) {
  return (
    <Button type="button" variant="outline" data-print="hide" data-testid="print" onClick={() => window.print()}>
      <Printer aria-hidden />
      {label}
    </Button>
  );
}
