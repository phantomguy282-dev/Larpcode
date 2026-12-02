-- =====================================================================
-- LARPCODE — migration 002: avatar, moderação, admin por key, ban por IP
-- Alvo: banco MySQL existente `sql10841730` em sql10.freesqldatabase.com
-- Compatível com MySQL 5.5.62. Idempotente: ALTER ADD COLUMN é protegido
-- por checagem em information_schema (executado via script de aplicação).
-- Nunca recria tabelas nem substitui o banco.
-- =====================================================================

-- profiles.avatar_url guarda apenas o caminho local servido por /public/avatars/.
ALTER TABLE profiles
  ADD COLUMN avatar_url VARCHAR(191) NULL DEFAULT NULL AFTER accent;

-- Moderação pré-publicação: todo conteúdo novo entra como 'pending'.
ALTER TABLE skills
  ADD COLUMN status VARCHAR(16) NOT NULL DEFAULT 'approved' AFTER kind,
  ADD COLUMN moderated_by BIGINT UNSIGNED NULL DEFAULT NULL AFTER status,
  ADD COLUMN moderated_at DATETIME NULL DEFAULT NULL AFTER moderated_by,
  ADD COLUMN rejection_reason VARCHAR(300) NOT NULL DEFAULT '' AFTER moderated_at,
  ADD KEY ix_skills_status_created (status, created_at);

-- Keys de admin: apenas o hash da key é persistido; a key em claro aparece
-- só no momento da geração e nunca volta ao cliente.
CREATE TABLE IF NOT EXISTS admin_keys (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  key_hash VARCHAR(64) NOT NULL,
  label VARCHAR(80) NOT NULL DEFAULT '',
  created_by BIGINT UNSIGNED NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  revoked TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admin_keys_hash (key_hash),
  KEY ix_admin_keys_revoked (revoked)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Banimento por IP: ip_hash = sha256(AUTH_SECRET + ':' + ip), nunca IP claro.
CREATE TABLE IF NOT EXISTS ip_bans (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  ip_hash VARCHAR(64) NOT NULL,
  reason VARCHAR(300) NOT NULL DEFAULT '',
  expires_at DATETIME NULL DEFAULT NULL,
  created_by BIGINT UNSIGNED NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_ip_bans_hash (ip_hash),
  KEY ix_ip_bans_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Auditoria mínima das decisões de moderação.
CREATE TABLE IF NOT EXISTS moderation_log (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  skill_id BIGINT UNSIGNED NOT NULL,
  admin_id BIGINT UNSIGNED NOT NULL,
  action VARCHAR(16) NOT NULL,
  reason VARCHAR(300) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_moderation_log_skill (skill_id),
  KEY ix_moderation_log_admin (admin_id),
  CONSTRAINT fk_moderation_log_skill FOREIGN KEY (skill_id) REFERENCES skills (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
