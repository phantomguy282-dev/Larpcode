// language: TypeScript, file: lib/validation.ts, target: Next.js 15 / zod 3
// *Every API body is validated here before reaching a parameterized query.*

import { z } from "zod";

const RESERVED_USERNAMES = new Set(["admin", "keyadmin", "larpcode", "system", "root", "moderator"]);

const username = z
  .string()
  .trim()
  .min(3, "usuário precisa de 3 a 32 caracteres")
  .max(32, "usuário precisa de 3 a 32 caracteres")
  .regex(/^[a-zA-Z0-9_]+$/, "use apenas letras, números e _")
  .transform((value) => value.toLowerCase())
  .refine((value) => !RESERVED_USERNAMES.has(value), "este nome de usuário é reservado");

const password = z
  .string()
  .min(12, "senha precisa de ao menos 12 caracteres")
  .max(128, "senha muito longa")
  .regex(/[a-zA-Z]/, "senha precisa de letras")
  .regex(/[0-9]/, "senha precisa de números");

export const registerSchema = z.object({
  username,
  email: z.string().trim().toLowerCase().email("e-mail inválido").max(191),
  password,
  displayName: z.string().trim().max(80).optional().default(""),
});

const loginIdentifier = z
  .string()
  .trim()
  .min(1, "informe e-mail, usuário ou \"admin\"")
  .max(191)
  .transform((value) => value.toLowerCase());

export const loginSchema = z.object({
  identifier: loginIdentifier,
  password: z.string().min(1).max(128),
});

export const skillSchema = z.object({
  title: z.string().trim().min(3, "título muito curto").max(180),
  summary: z.string().trim().max(500).default(""),
  content: z.string().min(1, "conteúdo obrigatório").max(500_000, "conteúdo muito grande"),
  kind: z
    .enum(["skill", "jailbreak", "system-prompt", "prompt", "agent", "workflow", "snippet", "document"])
    .default("skill"),
  categoryId: z.number().int().positive().nullable().default(null),
  tags: z.array(z.string().trim().min(1).max(60)).max(10, "máximo de 10 tags").default([]),
  fileName: z.string().trim().max(255).default(""),
  fileSize: z.number().int().min(0).max(2 * 1024 * 1024).default(0),
});

export const skillUpdateSchema = skillSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  "nenhum campo para atualizar",
);

export const profileSchema = z.object({
  displayName: z.string().trim().min(1).max(80),
  bio: z.string().trim().max(2000).default(""),
  location: z.string().trim().max(120).default(""),
  website: z
    .union([z.literal(""), z.string().trim().url("url inválida").max(255)])
    .default(""),
  github: z.string().trim().max(120).default(""),
  accent: z.enum(["indigo", "violet", "cyan", "emerald", "amber", "rose"]).default("indigo"),
  avatarUrl: z
    .union([z.literal(""), z.string().trim().regex(/^\/avatars\/[a-zA-Z0-9_-]+\.(png|jpe?g|webp)$/)])
    .default(""),
});

/** Avatar comes in as a base64 data URL, is decoded server-side and stored under /public/avatars. */
export const avatarSchema = z.object({
  dataUrl: z
    .string()
    .regex(/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=\s]+$/, "imagem PNG, JPEG ou WEBP inválida")
    .max(3 * 1024 * 1024, "imagem muito grande (máximo 2 MB)"),
});

export const adminKeySchema = z.object({
  label: z.string().trim().min(1, "identifique a key").max(80),
});

export const banSchema = z.object({
  ip: z.string().trim().min(3, "informe um IP ou hash").max(191),
  reason: z.string().trim().min(1, "informe o motivo").max(300),
  expiresAt: z
    .string()
    .trim()
    .datetime("data inválida")
    .optional()
    .nullable()
    .default(null),
});

export const banUpdateSchema = banSchema.pick({ reason: true }).extend({
  expiresAt: z.string().trim().datetime("data inválida").optional().nullable(),
  active: z.boolean().optional(),
});

export const moderationSchema = z.object({
  action: z.enum(["approve", "reject"]),
  reason: z.string().trim().max(300).default(""),
});

export const searchSchema = z.object({
  q: z.string().trim().max(120).default(""),
  category: z.string().trim().max(80).default(""),
  tag: z.string().trim().max(60).default(""),
  author: z.string().trim().max(32).default(""),
  sort: z.enum(["recent", "popular", "viewed", "title"]).default("recent"),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  perPage: z.coerce.number().int().min(1).max(48).default(12),
});

export const uploadSchema = z.object({
  fileName: z.string().trim().min(1).max(255),
  content: z.string().max(2 * 1024 * 1024, "arquivo muito grande"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type SkillParsed = z.infer<typeof skillSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type AvatarInput = z.infer<typeof avatarSchema>;
export type AdminKeyInput = z.infer<typeof adminKeySchema>;
export type BanInput = z.infer<typeof banSchema>;
export type ModerationInput = z.infer<typeof moderationSchema>;
export type SearchInput = z.infer<typeof searchSchema>;

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
export const ALLOWED_EXTENSIONS = new Set(["md", "markdown", "txt"]);
