// language: TypeScript, file: lib/queries.ts, target: Next.js 15 / MySQL 5.5+
// *All dynamic SQL comes from fixed whitelists; all values are bound parameters.*

import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import {
  dbExecute,
  dbQuery,
  dbQueryOne,
  withTransaction,
  type PoolConnection,
  type ResultSetHeader,
  type RowDataPacket,
  type SqlParam,
} from "@/lib/db";
import { slugify, uniqueSlug } from "@/lib/utils";
import type { SearchInput } from "@/lib/validation";
import type {
  AdminKeyRecord,
  AdminOverview,
  CategoryRecord,
  FileRecord,
  IpBanRecord,
  ModerationLogRecord,
  Paginated,
  ProfileRecord,
  PublicProfile,
  SessionUser,
  SkillDetail,
  SkillFilters,
  SkillInput,
  SkillListRow,
  SkillStatus,
  TagRecord,
  UserRecord,
} from "@/lib/types";

const BASE_FROM = `
  FROM skills s
  JOIN users u ON u.id = s.user_id
  LEFT JOIN profiles p ON p.user_id = u.id
  LEFT JOIN categories c ON c.id = s.category_id
`;

const SKILL_SELECT = `
  SELECT s.id, s.slug, s.title, s.summary, s.kind, s.status,
         COALESCE(s.rejection_reason, '') AS rejection_reason,
         s.file_name, s.file_size,
         s.views_count, s.favorites_count, s.created_at,
         COALESCE(s.updated_at, s.created_at) AS updated_at,
         s.user_id AS author_id, u.username AS author_username,
         COALESCE(NULLIF(p.display_name, ''), u.username) AS author_name,
         p.avatar_url AS author_avatar_url,
         c.id AS category_id, c.name AS category_name, c.slug AS category_slug,
         c.accent AS category_accent,
         (SELECT GROUP_CONCAT(t.slug ORDER BY t.slug SEPARATOR ',')
            FROM skill_tags st JOIN tags t ON t.id = st.tag_id
           WHERE st.skill_id = s.id) AS tags
  ${BASE_FROM}
`;

const SORT_SQL: Record<string, string> = {
  recent: "s.created_at DESC, s.id DESC",
  popular: "s.favorites_count DESC, s.created_at DESC",
  viewed: "s.views_count DESC, s.created_at DESC",
  title: "s.title ASC",
};

interface CountRow extends RowDataPacket {
  total: number;
}

function buildWhere(filters: SkillFilters): { sql: string; params: SqlParam[] } {
  const clauses: string[] = [];
  const params: SqlParam[] = [];

  if (filters.q) {
    const like = `%${filters.q}%`;
    clauses.push("(s.title LIKE ? OR s.summary LIKE ? OR s.content LIKE ? OR u.username LIKE ?)");
    params.push(like, like, like, like);
  }
  if (filters.category) {
    clauses.push("c.slug = ?");
    params.push(filters.category);
  }
  if (filters.tag) {
    clauses.push(
      "EXISTS (SELECT 1 FROM skill_tags st JOIN tags t ON t.id = st.tag_id WHERE st.skill_id = s.id AND t.slug = ?)",
    );
    params.push(filters.tag);
  }
  if (filters.author) {
    clauses.push("u.username = ?");
    params.push(filters.author);
  }

  // Public listings never expose drafts or rejected content. Admin callers opt in
  // explicitly with includeAll, optionally narrowing to one status.
  if (!filters.includeAll) {
    clauses.push("s.status = ?");
    params.push(filters.status ?? "approved");
  } else if (filters.status) {
    clauses.push("s.status = ?");
    params.push(filters.status);
  }

  return {
    sql: clauses.length ? ` WHERE ${clauses.join(" AND ")}` : "",
    params,
  };
}

export async function listSkills(filters: SkillFilters = {}): Promise<Paginated<SkillListRow>> {
  const { sql: where, params } = buildWhere(filters);
  const page = Math.max(1, Math.floor(filters.page ?? 1));
  const perPage = Math.min(48, Math.max(1, Math.floor(filters.perPage ?? 12)));
  const sort = SORT_SQL[filters.sort ?? "recent"] ?? SORT_SQL.recent;

  const countRow = await dbQueryOne<CountRow>(
    `SELECT COUNT(*) AS total ${BASE_FROM}${where}`,
    params,
  );
  const total = Number(countRow?.total ?? 0);
  const rows = await dbQuery<SkillListRow[]>(
    `${SKILL_SELECT}${where} ORDER BY ${sort} LIMIT ? OFFSET ?`,
    [...params, perPage, (page - 1) * perPage],
  );

  return {
    items: rows,
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  };
}

export async function listSkillsByUser(
  userId: number,
  limit = 12,
  includeAll = false,
): Promise<SkillListRow[]> {
  return dbQuery<SkillListRow[]>(
    `${SKILL_SELECT} WHERE s.user_id = ?${includeAll ? "" : " AND s.status = 'approved'"} ORDER BY s.created_at DESC LIMIT ?`,
    [userId, limit],
  );
}

export async function listFavoriteSkills(
  userId: number,
  filters: Pick<SkillFilters, "page" | "perPage"> = {},
): Promise<Paginated<SkillListRow>> {
  const page = Math.max(1, Math.floor(filters.page ?? 1));
  const perPage = Math.min(48, Math.max(1, Math.floor(filters.perPage ?? 12)));
  const from = `
    FROM favorites f
    JOIN skills s ON s.id = f.skill_id
    JOIN users u ON u.id = s.user_id
    LEFT JOIN profiles p ON p.user_id = u.id
    LEFT JOIN categories c ON c.id = s.category_id
    WHERE f.user_id = ? AND s.status = 'approved'
  `;
  const countRow = await dbQueryOne<CountRow>(`SELECT COUNT(*) AS total ${from}`, [userId]);
  const total = Number(countRow?.total ?? 0);
  const rows = await dbQuery<SkillListRow[]>(
    `${SKILL_SELECT.replace(BASE_FROM, from)} ORDER BY f.created_at DESC, s.id DESC LIMIT ? OFFSET ?`,
    [userId, perPage, (page - 1) * perPage],
  );
  return { items: rows, total, page, perPage, totalPages: Math.max(1, Math.ceil(total / perPage)) };
}

export async function getSkillBySlug(
  slug: string,
  viewerId = 0,
  viewerIsAdmin = false,
): Promise<SkillDetail | null> {
  const row = await dbQueryOne<SkillDetail>(
    `SELECT s.*, s.user_id AS author_id,
            COALESCE(s.updated_at, s.created_at) AS updated_at,
            u.username AS author_username,
            COALESCE(NULLIF(p.display_name, ''), u.username) AS author_name,
            p.avatar_url AS author_avatar_url,
            c.name AS category_name, c.slug AS category_slug, c.accent AS category_accent,
            (SELECT GROUP_CONCAT(t.slug ORDER BY t.slug SEPARATOR ',')
               FROM skill_tags st JOIN tags t ON t.id = st.tag_id
              WHERE st.skill_id = s.id) AS tags,
            (SELECT COUNT(*) FROM favorites f WHERE f.skill_id = s.id AND f.user_id = ?) AS is_favorite
       FROM skills s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN profiles p ON p.user_id = u.id
       LEFT JOIN categories c ON c.id = s.category_id
      WHERE s.slug = ? AND (s.status = 'approved' OR s.user_id = ? OR ? = 1)
      LIMIT 1`,
    [viewerId, slug, viewerId, viewerIsAdmin ? 1 : 0],
  );
  return row;
}

export async function getSkillById(id: number): Promise<SkillDetail | null> {
  return dbQueryOne<SkillDetail>(
    `SELECT s.*, s.user_id AS author_id,
            COALESCE(s.updated_at, s.created_at) AS updated_at,
            u.username AS author_username,
            COALESCE(NULLIF(p.display_name, ''), u.username) AS author_name,
            p.avatar_url AS author_avatar_url,
            c.name AS category_name, c.slug AS category_slug, c.accent AS category_accent,
            (SELECT GROUP_CONCAT(t.slug ORDER BY t.slug SEPARATOR ',')
               FROM skill_tags st JOIN tags t ON t.id = st.tag_id
              WHERE st.skill_id = s.id) AS tags
       FROM skills s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN profiles p ON p.user_id = u.id
       LEFT JOIN categories c ON c.id = s.category_id
      WHERE s.id = ? LIMIT 1`,
    [id],
  );
}

export async function getRelatedSkills(
  skillId: number,
  categoryId: number | null,
  limit = 4,
): Promise<SkillListRow[]> {
  if (categoryId) {
    const rows = await dbQuery<SkillListRow[]>(
      `${SKILL_SELECT} WHERE s.category_id = ? AND s.id <> ? AND s.status = 'approved' ORDER BY s.favorites_count DESC LIMIT ?`,
      [categoryId, skillId, limit],
    );
    if (rows.length) return rows;
  }
  return dbQuery<SkillListRow[]>(
    `${SKILL_SELECT} WHERE s.id <> ? AND s.status = 'approved' ORDER BY s.created_at DESC LIMIT ?`,
    [skillId, limit],
  );
}

async function ensureTag(connection: PoolConnection, name: string): Promise<number> {
  const slug = slugify(name).slice(0, 60) || "tag";
  await connection.execute(
    "INSERT IGNORE INTO tags (name, slug) VALUES (?, ?)",
    [name.trim().slice(0, 60), slug],
  );
  const row = await connection.query<RowDataPacket[]>(
    "SELECT id FROM tags WHERE slug = ? LIMIT 1",
    [slug],
  );
  return Number(row[0][0].id);
}

async function replaceTags(
  connection: PoolConnection,
  skillId: number,
  tags: string[],
): Promise<void> {
  await connection.execute("DELETE FROM skill_tags WHERE skill_id = ?", [skillId]);
  for (const name of tags.slice(0, 10)) {
    const tagId = await ensureTag(connection, name);
    await connection.execute(
      "INSERT IGNORE INTO skill_tags (skill_id, tag_id) VALUES (?, ?)",
      [skillId, tagId],
    );
  }
}

export async function createSkill(
  user: SessionUser,
  input: SkillInput,
): Promise<{ id: number; slug: string }> {
  const slug = uniqueSlug(input.title);
  return withTransaction(async (connection) => {
    const [result] = await connection.execute<ResultSetHeader>(
      `INSERT INTO skills
        (user_id, category_id, slug, title, summary, content, kind, status, file_name, file_size, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, NOW())`,
      [
        user.id,
        input.categoryId,
        slug,
        input.title,
        input.summary,
        input.content,
        input.kind,
        input.fileName,
        input.fileSize,
      ],
    );
    const skillId = Number(result.insertId);
    await replaceTags(connection, skillId, input.tags);
    return { id: skillId, slug };
  });
}

export async function updateSkill(
  skillId: number,
  input: Partial<SkillInput>,
): Promise<void> {
  await withTransaction(async (connection) => {
    const fields: string[] = [];
    const params: SqlParam[] = [];
    const map: Array<[keyof SkillInput, string]> = [
      ["title", "title"],
      ["summary", "summary"],
      ["content", "content"],
      ["kind", "kind"],
      ["categoryId", "category_id"],
      ["fileName", "file_name"],
      ["fileSize", "file_size"],
    ];
    for (const [key, column] of map) {
      if (input[key] !== undefined) {
        fields.push(`${column} = ?`);
        params.push(input[key]);
      }
    }
    if (fields.length) {
      // Editing an approved post sends it back through moderation; drafts stay pending.
      fields.push("status = IF(status = 'approved', 'pending', status)");
      fields.push("rejection_reason = ''");
      fields.push("updated_at = NOW()");
      params.push(skillId);
      await connection.execute(`UPDATE skills SET ${fields.join(", ")} WHERE id = ?`, params);
    }
    if (input.tags) await replaceTags(connection, skillId, input.tags);
  });
}

export async function deleteSkill(skillId: number): Promise<void> {
  await dbExecute("DELETE FROM skills WHERE id = ?", [skillId]);
}

export async function attachFile(
  skillId: number,
  userId: number,
  fileName: string,
  mimeType: string,
  content: string,
): Promise<number> {
  const size = Buffer.byteLength(content, "utf8");
  const result = await dbExecute(
    `INSERT INTO files (skill_id, user_id, file_name, mime_type, size_bytes, content)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE mime_type = VALUES(mime_type), size_bytes = VALUES(size_bytes),
                            content = VALUES(content)`,
    [skillId, userId, fileName, mimeType, size, content],
  );
  await dbExecute("UPDATE skills SET file_name = ?, file_size = ? WHERE id = ?", [
    fileName,
    size,
    skillId,
  ]);
  return Number(result.insertId || result.affectedRows);
}

export async function getFileById(id: number): Promise<FileRecord | null> {
  return dbQueryOne<FileRecord>("SELECT * FROM files WHERE id = ? LIMIT 1", [id]);
}

export async function getFilesBySkill(skillId: number): Promise<FileRecord[]> {
  return dbQuery<FileRecord[]>(
    "SELECT id, skill_id, file_name, mime_type, size_bytes, created_at FROM files WHERE skill_id = ? ORDER BY id DESC",
    [skillId],
  );
}

export async function toggleFavorite(userId: number, skillId: number): Promise<boolean> {
  return withTransaction(async (connection) => {
    const rows = await connection.query<RowDataPacket[]>(
      "SELECT 1 FROM favorites WHERE user_id = ? AND skill_id = ? LIMIT 1",
      [userId, skillId],
    );
    const exists = rows[0].length > 0;
    if (exists) {
      await connection.execute("DELETE FROM favorites WHERE user_id = ? AND skill_id = ?", [
        userId,
        skillId,
      ]);
      await connection.execute(
        "UPDATE skills SET favorites_count = GREATEST(favorites_count - 1, 0) WHERE id = ?",
        [skillId],
      );
      return false;
    }
    await connection.execute("INSERT INTO favorites (user_id, skill_id) VALUES (?, ?)", [
      userId,
      skillId,
    ]);
    await connection.execute("UPDATE skills SET favorites_count = favorites_count + 1 WHERE id = ?", [
      skillId,
    ]);
    return true;
  });
}

export async function isFavorite(userId: number, skillId: number): Promise<boolean> {
  const row = await dbQueryOne<RowDataPacket>(
    "SELECT 1 FROM favorites WHERE user_id = ? AND skill_id = ? LIMIT 1",
    [userId, skillId],
  );
  return Boolean(row);
}

export async function recordView(
  skillId: number,
  userId: number | null,
  ipHash: string,
): Promise<boolean> {
  return withTransaction(async (connection) => {
    const rows = await connection.query<RowDataPacket[]>(
      `SELECT id FROM views
        WHERE skill_id = ? AND ip_hash = ? AND created_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)
        LIMIT 1`,
      [skillId, ipHash],
    );
    if (rows[0].length) return false;
    await connection.execute(
      "INSERT INTO views (skill_id, user_id, ip_hash) VALUES (?, ?, ?)",
      [skillId, userId, ipHash],
    );
    await connection.execute("UPDATE skills SET views_count = views_count + 1 WHERE id = ?", [
      skillId,
    ]);
    return true;
  });
}

export async function getCategories(): Promise<CategoryRecord[]> {
  return dbQuery<CategoryRecord[]>("SELECT * FROM categories ORDER BY name ASC");
}

/** Contagem de skills por categoria em uma única query — evita o N+1 da página /categorias. */
export async function getCategorySkillCounts(): Promise<Record<number, number>> {
  const rows = await dbQuery<Array<RowDataPacket & { id: number; total: number }>>(
    `SELECT c.id, COUNT(s.id) AS total
       FROM categories c
       LEFT JOIN skills s ON s.category_id = c.id
      GROUP BY c.id`,
  );
  const counts: Record<number, number> = {};
  for (const row of rows) counts[Number(row.id)] = Number(row.total);
  return counts;
}

export async function getCategoryBySlug(slug: string): Promise<CategoryRecord | null> {
  return dbQueryOne<CategoryRecord>("SELECT * FROM categories WHERE slug = ? LIMIT 1", [slug]);
}

export async function getCategoryById(id: number): Promise<CategoryRecord | null> {
  return dbQueryOne<CategoryRecord>("SELECT * FROM categories WHERE id = ? LIMIT 1", [id]);
}

export async function getTags(limit = 40): Promise<TagRecord[]> {
  return dbQuery<TagRecord[]>("SELECT * FROM tags ORDER BY name ASC LIMIT ?", [limit]);
}

export async function getPopularTags(limit = 18): Promise<Array<TagRecord & { uses: number }>> {
  return dbQuery<Array<TagRecord & { uses: number }>>(
    `SELECT t.id, t.name, t.slug, COUNT(st.skill_id) AS uses
       FROM tags t JOIN skill_tags st ON st.tag_id = t.id
      GROUP BY t.id, t.name, t.slug
      ORDER BY uses DESC, t.name ASC
      LIMIT ?`,
    [limit],
  );
}

export async function insertUser(
  username: string,
  email: string,
  passwordHash: string,
  displayName: string,
): Promise<number> {
  return withTransaction(async (connection) => {
    const [result] = await connection.execute<ResultSetHeader>(
      "INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, 'member')",
      [username, email, passwordHash],
    );
    const userId = Number(result.insertId);
    await connection.execute(
      "INSERT INTO profiles (user_id, display_name, bio, location, website, github, accent) VALUES (?, ?, '', '', '', '', 'indigo')",
      [userId, displayName.slice(0, 80) || username],
    );
    return userId;
  });
}

export async function findUserByEmail(email: string): Promise<UserRecord | null> {
  return dbQueryOne<UserRecord>("SELECT * FROM users WHERE email = ? LIMIT 1", [email]);
}

export async function findUserByUsername(username: string): Promise<UserRecord | null> {
  return dbQueryOne<UserRecord>("SELECT * FROM users WHERE username = ? LIMIT 1", [username]);
}

export async function findUserByIdentifier(identifier: string): Promise<UserRecord | null> {
  const value = identifier.trim().toLowerCase();
  if (!value) return null;
  if (value.includes("@")) {
    return findUserByEmail(value);
  }
  return findUserByUsername(value);
}

export async function userExists(username: string, email: string): Promise<boolean> {
  const row = await dbQueryOne<CountRow>(
    "SELECT COUNT(*) AS total FROM users WHERE username = ? OR email = ?",
    [username, email],
  );
  return Number(row?.total ?? 0) > 0;
}

export async function getUserById(id: number): Promise<UserRecord | null> {
  return dbQueryOne<UserRecord>("SELECT * FROM users WHERE id = ? LIMIT 1", [id]);
}

export async function getProfileByUser(userId: number): Promise<ProfileRecord | null> {
  return dbQueryOne<ProfileRecord>(
    `SELECT p.*, u.username, u.email
       FROM profiles p JOIN users u ON u.id = p.user_id
      WHERE p.user_id = ? LIMIT 1`,
    [userId],
  );
}

export async function getPublicProfile(username: string): Promise<PublicProfile | null> {
  return dbQueryOne<PublicProfile>(
    `SELECT p.*, u.username, u.email, u.created_at AS joined,
            (SELECT COUNT(*) FROM skills s WHERE s.user_id = u.id) AS skills_count,
            (SELECT COALESCE(SUM(s.views_count), 0) FROM skills s WHERE s.user_id = u.id) AS total_views,
            (SELECT COALESCE(SUM(s.favorites_count), 0) FROM skills s WHERE s.user_id = u.id) AS total_favorites
       FROM profiles p JOIN users u ON u.id = p.user_id
      WHERE u.username = ? LIMIT 1`,
    [username],
  );
}

export async function updateProfile(userId: number, input: {
  displayName: string;
  bio: string;
  location: string;
  website: string;
  github: string;
  accent: string;
  avatarUrl?: string;
}): Promise<void> {
  // avatar_url is only written when the client sends a new path; an empty string keeps
  // the stored picture so saving the bio never wipes the avatar.
  if (input.avatarUrl) {
    await dbExecute(
      `UPDATE profiles
          SET display_name = ?, bio = ?, location = ?, website = ?, github = ?, accent = ?,
              avatar_url = ?, updated_at = NOW()
        WHERE user_id = ?`,
      [
        input.displayName,
        input.bio,
        input.location,
        input.website,
        input.github,
        input.accent,
        input.avatarUrl,
        userId,
      ],
    );
    return;
  }
  await dbExecute(
    `UPDATE profiles
        SET display_name = ?, bio = ?, location = ?, website = ?, github = ?, accent = ?,
            updated_at = NOW()
      WHERE user_id = ?`,
    [
      input.displayName,
      input.bio,
      input.location,
      input.website,
      input.github,
      input.accent,
      userId,
    ],
  );
}

export async function setProfileAvatar(userId: number, avatarUrl: string | null): Promise<void> {
  await dbExecute("UPDATE profiles SET avatar_url = ?, updated_at = NOW() WHERE user_id = ?", [
    avatarUrl,
    userId,
  ]);
}

export async function getStats(): Promise<{
  skills: number;
  members: number;
  views: number;
  favorites: number;
}> {
  const row = await dbQueryOne<RowDataPacket & {
    skills: number;
    members: number;
    views: number;
    favorites: number;
  }>(
    `SELECT (SELECT COUNT(*) FROM skills) AS skills,
            (SELECT COUNT(*) FROM users) AS members,
            (SELECT COALESCE(SUM(views_count), 0) FROM skills) AS views,
            (SELECT COALESCE(SUM(favorites_count), 0) FROM skills) AS favorites`,
  );
  return {
    skills: Number(row?.skills ?? 0),
    members: Number(row?.members ?? 0),
    views: Number(row?.views ?? 0),
    favorites: Number(row?.favorites ?? 0),
  };
}

/* ══════════════════════════════════════════════════════════════════════════
   MODERAÇÃO — fila, decisão e trilha de auditoria
   ══════════════════════════════════════════════════════════════════════════ */

/** Fila de revisão: mais antigo primeiro, porque ninguém gosta de esperar. */
export async function getPendingSkills(limit = 60): Promise<SkillListRow[]> {
  return dbQuery<SkillListRow[]>(
    `${SKILL_SELECT} WHERE s.status = 'pending' ORDER BY s.created_at ASC LIMIT ?`,
    [limit],
  );
}

export async function getModerationLog(limit = 40): Promise<ModerationLogRecord[]> {
  return dbQuery<ModerationLogRecord[]>(
    `SELECT m.id, m.skill_id, m.admin_id, m.action, m.reason, m.created_at,
            s.title AS skill_title, s.slug AS skill_slug, u.username AS admin_username
       FROM moderation_log m
       LEFT JOIN skills s ON s.id = m.skill_id
       LEFT JOIN users u ON u.id = m.admin_id
      ORDER BY m.created_at DESC, m.id DESC
      LIMIT ?`,
    [limit],
  );
}

/**
 * Aprova ou rejeita conteúdo e grava o log na mesma transação — decisão sem
 * trilha não é decisão, é chute com sotaque de autoridade.
 */
export async function setModerationStatus(
  skillId: number,
  adminId: number,
  status: Exclude<SkillStatus, "pending">,
  reason = "",
): Promise<void> {
  const trimmed = reason.trim().slice(0, 300);
  await withTransaction(async (connection) => {
    const [result] = await connection.execute<ResultSetHeader>(
      `UPDATE skills
          SET status = ?, moderated_by = ?, moderated_at = NOW(), rejection_reason = ?
        WHERE id = ?`,
      [status, adminId, status === "rejected" ? trimmed : "", skillId],
    );
    if (result.affectedRows === 0) {
      throw new Error("conteúdo não encontrado");
    }
    await connection.execute(
      "INSERT INTO moderation_log (skill_id, admin_id, action, reason) VALUES (?, ?, ?, ?)",
      [skillId, adminId, status === "approved" ? "approve" : "reject", trimmed],
    );
  });
}

export async function getModerationCounts(): Promise<{
  pending: number;
  approved: number;
  rejected: number;
}> {
  const row = await dbQueryOne<RowDataPacket & {
    pending: number;
    approved: number;
    rejected: number;
  }>(
    `SELECT SUM(status = 'pending') AS pending,
            SUM(status = 'approved') AS approved,
            SUM(status = 'rejected') AS rejected
       FROM skills`,
  );
  return {
    pending: Number(row?.pending ?? 0),
    approved: Number(row?.approved ?? 0),
    rejected: Number(row?.rejected ?? 0),
  };
}

/* ══════════════════════════════════════════════════════════════════════════
   ADMIN KEYS — hash persistido, texto claro devolvido uma única vez
   ══════════════════════════════════════════════════════════════════════════ */

export function hashAdminKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

export async function createAdminKey(
  label: string,
  createdBy: number | null,
): Promise<{ id: number; key: string; label: string }> {
  const key = `larp_${randomBytes(24).toString("hex")}`;
  const keyHash = hashAdminKey(key);
  const result = await dbExecute(
    "INSERT INTO admin_keys (key_hash, label, created_by, revoked) VALUES (?, ?, ?, 0)",
    [keyHash, label.trim().slice(0, 80), createdBy],
  );
  return { id: Number(result.insertId), key, label: label.trim().slice(0, 80) };
}

export async function listAdminKeys(): Promise<AdminKeyRecord[]> {
  return dbQuery<AdminKeyRecord[]>(
    `SELECT id, label, created_by, created_at, revoked
       FROM admin_keys
      ORDER BY revoked ASC, created_at DESC, id DESC`,
  );
}

export async function revokeAdminKey(id: number): Promise<void> {
  await dbExecute("UPDATE admin_keys SET revoked = 1 WHERE id = ?", [id]);
}

export async function findAdminKeyByHash(keyHash: string): Promise<AdminKeyRecord | null> {
  return dbQueryOne<AdminKeyRecord>(
    "SELECT id, label, created_by, created_at, revoked FROM admin_keys WHERE key_hash = ? AND revoked = 0 LIMIT 1",
    [keyHash],
  );
}

/** Aumenta o contador de uso sem expor nada; não bloqueia se a coluna não existir. */
export async function countActiveAdminKeys(): Promise<number> {
  const row = await dbQueryOne<CountRow>(
    "SELECT COUNT(*) AS total FROM admin_keys WHERE revoked = 0",
  );
  return Number(row?.total ?? 0);
}

/**
 * Conta-sistema dos logins por key. Não tem senha utilizável: o hash é gerado
 * pelo chamador e nunca é comparado com entrada do usuário.
 */
export async function ensureAdminUserByKeyLogin(passwordHash: string): Promise<number> {
  return withTransaction(async (conn) => {
    // Demote any other admin accounts (safety: single admin key user)
    await conn.execute<ResultSetHeader>(
      "UPDATE users SET email = CONCAT('demoted-admin-', id, '@larpcode.internal'), password_hash = '', role = 'member' WHERE role = 'admin' AND username <> 'admin' AND username <> 'keyadmin'",
    );

    // Find canonical admin by username 'admin' or legacy 'keyadmin'
    const [rows] = await conn.execute<RowDataPacket[] & { id: number; username: string }[]>(
      "SELECT id, username FROM users WHERE username IN ('admin', 'keyadmin') ORDER BY (username = 'admin') DESC, id ASC LIMIT 2 FOR UPDATE",
    );

    let adminId: number | null = null;
    const canonical = rows.find((r) => r.username === "admin");
    const legacy = rows.find((r) => r.username === "keyadmin");

    if (canonical) {
      adminId = Number(canonical.id);
      await conn.execute<ResultSetHeader>(
        "UPDATE users SET role = 'admin', password_hash = ?, email = COALESCE(NULLIF(email,''), 'admin@larpcode.internal') WHERE id = ?",
        [passwordHash, adminId],
      );
      // Demote legacy keyadmin if it's a different row
      if (legacy && Number(legacy.id) !== adminId) {
        await conn.execute<ResultSetHeader>(
          "UPDATE users SET email = CONCAT('demoted-admin-', id, '@larpcode.internal'), password_hash = '', role = 'member' WHERE id = ?",
          [Number(legacy.id)],
        );
      }
    } else if (legacy) {
      // Migrate legacy keyadmin -> admin
      adminId = Number(legacy.id);
      // Ensure username 'admin' is free
      await conn.execute<ResultSetHeader>(
        "UPDATE users SET username = 'admin', role = 'admin', password_hash = ?, email = 'admin@larpcode.internal' WHERE id = ?",
        [passwordHash, adminId],
      );
      await conn.execute<ResultSetHeader>(
        "INSERT INTO profiles (user_id, display_name, bio, location, website, github, accent) VALUES (?, 'Administra\u00e7\u00e3o', '', '', '', '', 'indigo') ON DUPLICATE KEY UPDATE display_name = VALUES(display_name)",
        [adminId],
      );
    } else {
      // Create fresh admin user
      const result = await conn.execute<ResultSetHeader>(
        `INSERT INTO users (username, email, password_hash, role)
         VALUES ('admin', 'admin@larpcode.internal', ?, 'admin')`,
        [passwordHash],
      );
      adminId = Number(result[0].insertId);
      await conn.execute<ResultSetHeader>(
        "INSERT INTO profiles (user_id, display_name, bio, location, website, github, accent) VALUES (?, 'Administração', '', '', '', '', 'indigo')",
        [adminId],
      );
    }

    // Demote any other admins except the canonical one
    await conn.execute<ResultSetHeader>(
      "UPDATE users SET email = CONCAT('demoted-admin-', id, '@larpcode.internal'), password_hash = '', role = 'member' WHERE role = 'admin' AND id <> ?",
      [adminId],
    );

    return adminId;
  });
}

/* ══════════════════════════════════════════════════════════════════════════
   BANS POR IP — sempre hash, nunca o IP em claro
   ══════════════════════════════════════════════════════════════════════════ */

export async function listIpBans(): Promise<IpBanRecord[]> {
  return dbQuery<IpBanRecord[]>(
    `SELECT id, ip_hash, reason, expires_at, created_by, created_at
       FROM ip_bans
      ORDER BY (expires_at IS NULL) DESC, created_at DESC, id DESC`,
  );
}

export async function findActiveIpBan(ipHash: string): Promise<IpBanRecord | null> {
  return dbQueryOne<IpBanRecord>(
    `SELECT id, ip_hash, reason, expires_at, created_by, created_at
       FROM ip_bans
      WHERE ip_hash = ? AND (expires_at IS NULL OR expires_at > NOW())
      LIMIT 1`,
    [ipHash],
  );
}

/**
 * Um IP tem um ban por vez (uq_ip_bans_hash). Rebanir atualiza motivo e prazo
 * em vez de estourar a unique key na cara do operador.
 */
export async function createIpBan(
  ipHash: string,
  reason: string,
  expiresAt: string | null,
  createdBy: number | null,
): Promise<number> {
  const result = await dbExecute(
    `INSERT INTO ip_bans (ip_hash, reason, expires_at, created_by)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       reason = VALUES(reason),
       expires_at = VALUES(expires_at),
       created_by = VALUES(created_by),
       created_at = CURRENT_TIMESTAMP`,
    [ipHash, reason.trim().slice(0, 300), expiresAt, createdBy],
  );
  return Number(result.insertId);
}

export async function updateIpBan(
  id: number,
  patch: { reason?: string; expiresAt?: string | null; active?: boolean },
): Promise<void> {
  const sets: string[] = [];
  const params: SqlParam[] = [];

  if (typeof patch.reason === "string") {
    sets.push("reason = ?");
    params.push(patch.reason.trim().slice(0, 300));
  }
  if (patch.expiresAt !== undefined) {
    sets.push("expires_at = ?");
    params.push(patch.expiresAt);
  }
  if (patch.active === false) {
    // Expirado por decisão: data no passado desativa sem apagar o histórico.
    sets.push("expires_at = ?");
    params.push("2000-01-01 00:00:00");
  }
  if (patch.active === true) {
    sets.push("expires_at = ?");
    params.push(patch.expiresAt ?? null);
  }
  if (!sets.length) return;

  params.push(id);
  await dbExecute(`UPDATE ip_bans SET ${sets.join(", ")} WHERE id = ?`, params);
}

export async function deleteIpBan(id: number): Promise<void> {
  await dbExecute("DELETE FROM ip_bans WHERE id = ?", [id]);
}

export async function countActiveBans(): Promise<number> {
  const row = await dbQueryOne<CountRow>(
    "SELECT COUNT(*) AS total FROM ip_bans WHERE expires_at IS NULL OR expires_at > NOW()",
  );
  return Number(row?.total ?? 0);
}

/* ══════════════════════════════════════════════════════════════════════════
   PAINEL — tudo o que o admin precisa numa ida ao banco
   ══════════════════════════════════════════════════════════════════════════ */

export async function getAdminOverview(): Promise<AdminOverview> {
  const [stats, queue, recentLog, bans, keys] = await Promise.all([
    dbQueryOne<RowDataPacket & {
      skills: number;
      pending: number;
      approved: number;
      rejected: number;
      members: number;
      active_bans: number;
      admin_keys: number;
    }>(
      `SELECT (SELECT COUNT(*) FROM skills) AS skills,
              (SELECT COUNT(*) FROM skills WHERE status = 'pending') AS pending,
              (SELECT COUNT(*) FROM skills WHERE status = 'approved') AS approved,
              (SELECT COUNT(*) FROM skills WHERE status = 'rejected') AS rejected,
              (SELECT COUNT(*) FROM users) AS members,
              (SELECT COUNT(*) FROM ip_bans WHERE expires_at IS NULL OR expires_at > NOW()) AS active_bans,
              (SELECT COUNT(*) FROM admin_keys WHERE revoked = 0) AS admin_keys`,
    ),
    getPendingSkills(20),
    getModerationLog(20),
    listIpBans(),
    listAdminKeys(),
  ]);

  return {
    stats: {
      skills: Number(stats?.skills ?? 0),
      pending: Number(stats?.pending ?? 0),
      approved: Number(stats?.approved ?? 0),
      rejected: Number(stats?.rejected ?? 0),
      members: Number(stats?.members ?? 0),
      activeBans: Number(stats?.active_bans ?? 0),
      adminKeys: Number(stats?.admin_keys ?? 0),
    },
    queue,
    recentLog,
    bans,
    keys,
  };
}

export function normalizeSearch(input: Partial<SearchInput>): SearchInput {
  return {
    q: (input.q ?? "").trim().slice(0, 120),
    category: (input.category ?? "").trim().slice(0, 80),
    tag: (input.tag ?? "").trim().slice(0, 60),
    author: (input.author ?? "").trim().slice(0, 32),
    sort: input.sort && SORT_SQL[input.sort] ? input.sort : "recent",
    page: Math.max(1, Math.floor(input.page ?? 1)),
    perPage: Math.min(48, Math.max(1, Math.floor(input.perPage ?? 12))),
  };
}
