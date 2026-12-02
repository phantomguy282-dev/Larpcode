// language: TypeScript, file: components/markdown-viewer.tsx, target: Next.js 15 (client)
// *Untrusted contributor text is rendered through rehype-sanitize; raw HTML never reaches the DOM.*

"use client";

import { useMemo } from "react";
import ReactMarkdown from "react-markdown";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import remarkGfm from "remark-gfm";

const schema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    code: [...(defaultSchema.attributes?.code ?? []), ["className", /^language-/]],
  },
};

export function MarkdownViewer({ content }: { content: string }) {
  const rendered = useMemo(() => content.replace(/\r\n/g, "\n"), [content]);
  return (
    <div className="prose-larpcode">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeSanitize, schema]]}
        skipHtml
      >
        {rendered}
      </ReactMarkdown>
    </div>
  );
}
