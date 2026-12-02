// language: TypeScript, file: lib/utils.ts, target: Next.js 15

export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180);
}

export function uniqueSlug(base: string): string {
  return `${slugify(base) || "item"}-${Date.now().toString(36)}`;
}

export function formatNumber(value: number): string {
  if (value < 1000) return String(value);
  if (value < 1_000_000) return `${(value / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}m`;
}

export function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

export function formatDate(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatDateTime(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(date);
}

export function relativeTime(value: Date | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "agora";
  const date = value instanceof Date ? value : new Date(value);
  const time = date.getTime();
  if (!Number.isFinite(time)) return "agora";
  const seconds = Math.max(0, Math.floor((Date.now() - time) / 1000));
  if (seconds < 60) return "agora";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `há ${days} d`;
  const months = Math.floor(days / 30);
  if (months < 12) return `há ${months} mês${months > 1 ? "es" : ""}`;
  return `há ${Math.floor(months / 12)} ano${months > 11 ? "s" : ""}`;
}

export function splitTags(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return raw.split(",").filter(Boolean);
}

export function parsePositiveInt(value: string | number | undefined, fallback: number): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function safeFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "arquivo.txt";
  return base
    .normalize("NFKD")
    .replace(/[^\w.\- ]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 180);
}

export function excerpt(text: string, length = 220): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > length ? `${clean.slice(0, length).trim()}…` : clean;
}

export function absoluteUrl(path: string): string {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return `${site.replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Profile accents are stored by name; the hex is only ever derived for display. */
export const ACCENTS = [
  { value: "indigo", label: "Índigo", hex: "#6366f1" },
  { value: "violet", label: "Violeta", hex: "#8b5cf6" },
  { value: "cyan", label: "Ciano", hex: "#22d3ee" },
  { value: "emerald", label: "Esmeralda", hex: "#34d399" },
  { value: "amber", label: "Âmbar", hex: "#fbbf24" },
  { value: "rose", label: "Rosa", hex: "#fb7185" },
] as const;

export function accentHex(value: string | null | undefined): string {
  return ACCENTS.find((item) => item.value === value)?.hex ?? ACCENTS[0].hex;
}

export function initials(name: string | null | undefined): string {
  const clean = (name ?? "").trim();
  if (!clean) return "?";
  const parts = clean.split(/[\s_-]+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
