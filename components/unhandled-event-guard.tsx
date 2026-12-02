// language: TypeScript, file: components/unhandled-event-guard.tsx, target: Next.js 15 client
// *Narrow safety net: some extensions and aborted resource loads reject with a bare DOM Event.
//  React/Next then stringifies it as "[object Event]" and shows an unusable dev overlay.
//  We only swallow that exact shape (a DOM Event that is not an Error and has no stack);
//  real errors and every Error-derived rejection stay untouched.*

"use client";

import { useEffect } from "react";

export function UnhandledEventGuard() {
  useEffect(() => {
    function onUnhandledRejection(event: PromiseRejectionEvent) {
      const reason: unknown = event.reason;
      if (typeof Event === "undefined" || !(reason instanceof Event)) return;
      if (reason instanceof Error) return;
      if (typeof (reason as { stack?: unknown }).stack === "string") return;
      event.preventDefault();
    }

    window.addEventListener("unhandledrejection", onUnhandledRejection);
    return () => window.removeEventListener("unhandledrejection", onUnhandledRejection);
  }, []);

  return null;
}
