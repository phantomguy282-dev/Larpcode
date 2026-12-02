// language: TypeScript, file: components/skill-form.tsx, target: Next.js 15 client
// *Content lives in the textarea; the .md/.txt picker reads the file client-side and drops it in.*

"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ShieldCheck } from "lucide-react";
import type { CategoryRecord } from "@/lib/types";
import { ALLOWED_EXTENSIONS, MAX_UPLOAD_BYTES } from "@/lib/validation";
import { formatBytes, slugify } from "@/lib/utils";

const KINDS = [
  { value: "skill", label: "Skill" },
  { value: "jailbreak", label: "Jailbreak / persona" },
  { value: "system-prompt", label: "System prompt" },
  { value: "prompt", label: "Prompt" },
  { value: "agent", label: "Agente" },
  { value: "workflow", label: "Workflow" },
  { value: "snippet", label: "Snippet" },
  { value: "document", label: "Documento" },
];

export interface SkillFormInitial {
  title?: string;
  summary?: string;
  content?: string;
  kind?: string;
  categoryId?: number | null;
  tags?: string[];
  fileName?: string;
  fileSize?: number;
}

export function SkillForm({
  categories,
  mode,
  slug,
  initial,
}: {
  categories: CategoryRecord[];
  mode: "create" | "edit";
  slug?: string;
  initial?: SkillFormInitial;
}) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState({
    title: initial?.title ?? "",
    summary: initial?.summary ?? "",
    content: initial?.content ?? "",
    kind: initial?.kind ?? "skill",
    categoryId: initial?.categoryId ?? null,
    tags: (initial?.tags ?? []).join(", "),
    fileName: initial?.fileName ?? "",
    fileSize: initial?.fileSize ?? 0,
  });

  function set<K extends keyof typeof fields>(key: K, value: (typeof fields)[K]) {
    setFields((prev) => ({ ...prev, [key]: value }));
  }

  async function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      setError(`Extensão não permitida. Use ${[...ALLOWED_EXTENSIONS].join(", ")}.`);
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError(`Arquivo maior que ${formatBytes(MAX_UPLOAD_BYTES)}.`);
      return;
    }
    let text: string;
    try {
      text = await file.text();
    } catch {
      setError("Não foi possível ler o arquivo. Selecione-o novamente.");
      return;
    }
    setError(null);
    setFields((prev) => ({
      ...prev,
      content: text,
      fileName: file.name,
      fileSize: file.size,
      title: prev.title || file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
    }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (fields.content.trim().length === 0) {
      setError("O conteúdo não pode ficar vazio.");
      return;
    }

    const tags = fields.tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean)
      .slice(0, 10);

    const payload = {
      title: fields.title.trim(),
      summary: fields.summary.trim(),
      content: fields.content,
      kind: fields.kind,
      categoryId: fields.categoryId,
      tags,
      fileName: fields.fileName || `${slugify(fields.title) || "larpcode"}.md`,
      fileSize: fields.fileSize || new TextEncoder().encode(fields.content).length,
    };

    setPending(true);
    try {
      const endpoint = mode === "create" ? "/api/skills" : `/api/skills/${slug}`;
      const response = await fetch(endpoint, {
        method: mode === "create" ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        slug?: string;
        id?: number;
      };
      if (!response.ok) {
        setError(data.error ?? "Não foi possível salvar.");
        return;
      }
      const target = data.slug ?? slug;
      router.push(target ? `/s/${target}` : "/explorar");
    } catch {
      setError("Falha de rede. Tente novamente.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <p className="flex items-start gap-2.5 rounded-lg border border-amber-500/25 bg-amber-500/[0.07] px-4 py-3 text-xs leading-relaxed text-amber-200/90">
        <ShieldCheck size={15} className="mt-0.5 shrink-0" aria-hidden />
        <span>
          {mode === "create"
            ? "Toda publicação passa por revisão antes de aparecer no acervo. Você verá sua página normalmente, com um aviso de “em revisão”, enquanto a administração aprova."
            : "Ao salvar uma alteração, a publicação volta para revisão e sai do acervo público até ser aprovada novamente."}
        </span>
      </p>

      <div className="panel grid gap-4 p-5 sm:grid-cols-2">
        <label className="label sm:col-span-2">
          Título
          <input
            className="input mt-1"
            value={fields.title}
            onChange={(event) => set("title", event.target.value)}
            minLength={3}
            maxLength={180}
            required
          />
        </label>

        <label className="label sm:col-span-2">
          Resumo <span className="text-muted">(até 500 caracteres)</span>
          <textarea
            className="input mt-1 min-h-20 resize-y"
            value={fields.summary}
            onChange={(event) => set("summary", event.target.value)}
            maxLength={500}
            placeholder="Uma linha explicando o que esse recurso resolve."
          />
        </label>

        <label className="label">
          Tipo
          <select
            className="input mt-1"
            value={fields.kind}
            onChange={(event) => set("kind", event.target.value)}
          >
            {KINDS.map((kind) => (
              <option key={kind.value} value={kind.value}>
                {kind.label}
              </option>
            ))}
          </select>
        </label>

        <label className="label">
          Categoria
          <select
            className="input mt-1"
            value={fields.categoryId ?? ""}
            onChange={(event) =>
              set("categoryId", event.target.value ? Number(event.target.value) : null)
            }
          >
            <option value="">Sem categoria</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>

        <label className="label sm:col-span-2">
          Tags <span className="text-muted">(separadas por vírgula, máx. 10)</span>
          <input
            className="input mt-1"
            value={fields.tags}
            onChange={(event) => set("tags", event.target.value)}
            placeholder="prompt, jailbreak, claude, redteam"
          />
        </label>
      </div>

      <div className="panel flex flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-medium">Conteúdo Markdown / texto</span>
          <div className="flex items-center gap-2">
            <input
              ref={fileInput}
              type="file"
              accept=".md,.markdown,.txt,text/markdown,text/plain"
              className="hidden"
              onChange={onFile}
            />
            <button type="button" className="btn" onClick={() => fileInput.current?.click()}>
              Anexar .md / .txt
            </button>
            {fields.fileName ? (
              <span className="text-xs text-muted">
                {fields.fileName} · {formatBytes(fields.fileSize)}
              </span>
            ) : null}
          </div>
        </div>

        <textarea
          className="input min-h-[380px] resize-y font-mono text-[13px] leading-relaxed"
          value={fields.content}
          onChange={(event) => set("content", event.target.value)}
          placeholder="# Título&#10;&#10;Cole o prompt, skill ou documento aqui."
          spellCheck={false}
          required
        />
        <span className="text-xs text-muted">
          {fields.content.length.toLocaleString("pt-BR")} caracteres · limite 500.000
        </span>
      </div>

      {error && (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300" role="alert">
          {error}
        </p>
      )}

      <div className="flex items-center gap-3">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Salvando…" : mode === "create" ? "Publicar" : "Salvar alterações"}
        </button>
        <button type="button" className="btn" onClick={() => router.back()} disabled={pending}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
