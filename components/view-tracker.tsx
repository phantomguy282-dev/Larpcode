// language: TypeScript, file: components/view-tracker.tsx, target: Next.js 15 client
// *Fires once per mount; the server dedupes with an IP hash per hour, so a reload is cheap.*

"use client";

import { useEffect } from "react";

export function ViewTracker({ slug }: { slug: string }) {
  useEffect(() => {
    const key = `larpcode:view:${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* storage blocked — let the server dedupe */
    }
    void fetch(`/api/skills/${slug}/view`, { method: "POST", keepalive: true }).catch(() => {});
  }, [slug]);

  return null;
}
