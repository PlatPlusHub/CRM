import { type FormEvent, useActionState as useReactActionState } from "react";
import { unstable_isUnrecognizedActionError, unstable_rethrow } from "next/navigation";

type Unsure = { error: "unsure"; values: Record<string, string> };

/** What was typed, by field name; several ticks of one name are joined by commas, as the server hands them back. */
export function typedFields(data: Iterable<[string, FormDataEntryValue]>) {
  const typed: Record<string, string> = {};
  for (const [name, value] of data) {
    if (typeof value !== "string" || name.startsWith("$")) continue;
    typed[name] = typed[name] === undefined ? value : `${typed[name]},${value}`;
  }
  return typed;
}

/**
 * For a form with a select or a tick whose value React holds (`onReset={keepTyped}`). React empties a form after its action: such
 * a field then shows, and sends, its first choice again while the page still works with the chosen one.
 */
export const keepTyped = (event: FormEvent) => event.preventDefault();

/**
 * React's useActionState for a form that writes. When the answer never arrives (a phone loses its signal after Save), nobody
 * knows whether the server saved. The form then stays as it was typed and says so; sent again it carries the same page time
 * or key, by which the server finds what the first send made. The error page would drop both, so a second record followed.
 * An error the server itself reports has a digest and still opens the error page, which shows its reference. So does a page
 * left open over a release: the server did not know its action and saved nothing, and sending again can never work.
 */
export function useActionState<State>(send: (Unsure extends State ? unknown : never) & ((prev: State, data: FormData) => State | Promise<State>), initial: State) {
  return useReactActionState<State, FormData>(async (prev, data) => {
    try {
      return await send(prev as State, data);
    } catch (error) {
      unstable_rethrow(error);
      if ((error as { digest?: string }).digest || unstable_isUnrecognizedActionError(error)) throw error;
      return { error: "unsure", values: typedFields(data) } satisfies Unsure as State;
    }
  }, initial as Awaited<State>);
}
