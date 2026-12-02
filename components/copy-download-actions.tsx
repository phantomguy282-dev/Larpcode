// language: TypeScript, file: components/copy-download-actions.tsx, target: Next.js 15 client
// *Clipboard API needs a secure context; the fallback selects the text so ctrl+C still works.*

"use client";

import { useState } from "react";
import { safeFileName } from "@/lib/utils";

export function CopyDownloadActions({
  content,
  fileName,
  title,
}: {
  content: string;
  fileName: string;
  title: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(content);
      } else {
        const area = document.createElement("textarea");
        area.value = content;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        document.body.removeChild(area);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  function download() {
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = safeFileName(fileName || `${title}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex items-center gap-2">
      <button type="button" className="btn" onClick={copy}>
        {copied ? "Copiado ✓" : "Copiar"}
      </button>
      <button type="button" className="btn" onClick={download}>
        Baixar .md
      </button>
    </div>
  );
}
