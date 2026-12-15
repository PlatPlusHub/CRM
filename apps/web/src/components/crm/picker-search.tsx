"use client";

import { useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";

/**
 * The customer picker's search box (G22): each pause in typing sends the form, so typing a phone's digits narrows the list
 * without a click. The Search button stays for a keyboard user and for a page without script; a send of the form by any
 * other way drops the pending one, so one search goes out, not two.
 */
export function PickerSearch(props: React.ComponentProps<typeof Input>) {
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    const form = input.current?.form;
    const drop = () => clearTimeout(timer.current);
    form?.addEventListener("submit", drop);
    return () => {
      drop();
      form?.removeEventListener("submit", drop);
    };
  }, []);
  return (
    <Input
      {...props}
      ref={input}
      onChange={(event) => {
        const form = event.currentTarget.form;
        clearTimeout(timer.current);
        timer.current = setTimeout(() => form?.requestSubmit(), 350);
      }}
    />
  );
}
