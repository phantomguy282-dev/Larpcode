// language: TypeScript, file: lib/types.ts, target: Next.js 15

export type Role = "member" | "moderator" | "admin";
export type SkillStatus = "pending" | "approved" | "rejected";

export interface SessionUser {
  id: number;
  username: string;
  email: string;
  role: Role;
  displayName: string;
  avatarUrl: string | null;
}

export interface UserRecord {
  id: number;
  username: string;
  email: string;
  password_hash: string;
  role: Role;
  created_at: Date | string;
}

export interface CategoryRecord {
  id: number;
  name: string;
  slug: string;
  description: string;
  icon: string;
  accent: string;
}

export interface TagRecord {
  id: number;
  name: string;
  slug: string;
}

export interface SkillListRow {
  id: number;
  slug: string;
  title: string;
  summary: string;
  kind: string;
  status: SkillStatus;
  rejection_reason?: string;
  file_name: string;
  file_size: number;
  views_count: number;
  favorites_count: number;
  created_at: Date | string;
  updated_at: Date | string;
  author_id: number;
  author_username: string;
  author_name: string;
  author_avatar_url?: string | null;
  category_id: number | null;
  category_name: string | null;
  category_slug: string | null;
  category_accent: string | null;
  tags: string | null;
}

export interface SkillDetail extends SkillListRow {
  content: string;
  is_favorite?: number;
}

export interface FileRecord {
  id: number;
  skill_id: number;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  content: string;
  created_at: Date | string;
}

export interface ProfileRecord {
  id: number;
  user_id: number;
  username: string;
  email: string;
  display_name: string;
  bio: string | null;
  location: string;
  website: string;
  github: string;
  accent: string;
  avatar_url: string | null;
  created_at: Date | string;
}

export interface PublicProfile extends ProfileRecord {
  skills_count: number;
  total_views: number;
  total_favorites: number;
  joined: Date | string;
}

export type SortMode = "recent" | "popular" | "viewed" | "title";

export interface SkillFilters {
  q?: string;
  category?: string;
  tag?: string;
  author?: string;
  sort?: SortMode;
  page?: number;
  perPage?: number;
  status?: SkillStatus;
  includeAll?: boolean;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

export interface SkillInput {
  title: string;
  summary: string;
  content: string;
  kind: string;
  categoryId: number | null;
  tags: string[];
  fileName: string;
  fileSize: number;
}

export interface AdminKeyRecord {
  id: number;
  label: string;
  created_by: number | null;
  created_at: Date | string;
  revoked: number;
}

export interface IpBanRecord {
  id: number;
  ip_hash: string;
  reason: string;
  expires_at: Date | string | null;
  created_by: number | null;
  created_at: Date | string;
}

export interface ModerationLogRecord {
  id: number;
  skill_id: number;
  admin_id: number;
  action: string;
  reason: string;
  created_at: Date | string;
  skill_title?: string;
  skill_slug?: string;
  admin_username?: string;
}

export interface AdminOverview {
  stats: {
    skills: number;
    pending: number;
    approved: number;
    rejected: number;
    members: number;
    activeBans: number;
    adminKeys: number;
  };
  queue: SkillListRow[];
  recentLog: ModerationLogRecord[];
  bans: IpBanRecord[];
  keys: AdminKeyRecord[];
}
