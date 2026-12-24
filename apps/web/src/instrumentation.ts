import type { Instrumentation } from "next";

/**
 * One line per server error, so the log can be searched and counted: where it happened and the reference the error page
 * shows. Never the address, headers or message: an address can carry a search, and a database message a person's data.
 */
export const onRequestError: Instrumentation.onRequestError = (error, request, context) => {
  console.error(
    JSON.stringify({
      event: "request_error",
      reference: (error as { digest?: string }).digest ?? null,
      route: context.routePath,
      type: context.routeType,
      method: request.method,
    }),
  );
};
