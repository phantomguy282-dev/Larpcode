-- =====================================================================
-- LARPCODE — schema inicial
-- Alvo: banco MySQL existente `sql10841730` em sql10.freesqldatabase.com
-- Compatível com MySQL 5.5.62 (servidor do dump original).
-- Executar: mysql -h sql10.freesqldatabase.com -u sql10841730 -p sql10841730 < sql/001_init.sql
-- =====================================================================

SET FOREIGN_KEY_CHECKS = 0;

-- ---------------------------------------------------------------------
-- usuários e autenticação
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  username VARCHAR(32) NOT NULL,
  email VARCHAR(191) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'member',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- MySQL 5.5 allows only one CURRENT_TIMESTAMP TIMESTAMP per table; updated_at is written by the app.
  updated_at DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sessions (
  id VARCHAR(64) NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  expires_at DATETIME NOT NULL,
  revoked TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_sessions_user (user_id),
  KEY ix_sessions_expiry (expires_at),
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS profiles (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  display_name VARCHAR(80) NOT NULL DEFAULT '',
  bio TEXT,
  location VARCHAR(120) NOT NULL DEFAULT '',
  website VARCHAR(255) NOT NULL DEFAULT '',
  github VARCHAR(120) NOT NULL DEFAULT '',
  accent VARCHAR(20) NOT NULL DEFAULT 'indigo',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- MySQL 5.5 allows only one CURRENT_TIMESTAMP TIMESTAMP per table; updated_at is written by the app.
  updated_at DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_profiles_user (user_id),
  CONSTRAINT fk_profiles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- taxonomia
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(80) NOT NULL,
  slug VARCHAR(80) NOT NULL,
  description VARCHAR(300) NOT NULL DEFAULT '',
  icon VARCHAR(40) NOT NULL DEFAULT 'box',
  accent VARCHAR(20) NOT NULL DEFAULT 'indigo',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categories_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tags (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(60) NOT NULL,
  slug VARCHAR(60) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_tags_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- publicações
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS skills (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  category_id INT UNSIGNED NULL DEFAULT NULL,
  slug VARCHAR(191) NOT NULL,
  title VARCHAR(180) NOT NULL,
  summary VARCHAR(500) NOT NULL DEFAULT '',
  content LONGTEXT NOT NULL,
  kind VARCHAR(40) NOT NULL DEFAULT 'skill',
  file_name VARCHAR(255) NOT NULL DEFAULT '',
  file_size INT UNSIGNED NOT NULL DEFAULT 0,
  views_count INT UNSIGNED NOT NULL DEFAULT 0,
  favorites_count INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- MySQL 5.5 allows only one CURRENT_TIMESTAMP TIMESTAMP per table; updated_at is written by the app.
  updated_at DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_skills_slug (slug),
  KEY ix_skills_user (user_id),
  KEY ix_skills_category (category_id),
  KEY ix_skills_created (created_at),
  KEY ix_skills_views (views_count),
  KEY ix_skills_favorites (favorites_count),
  CONSTRAINT fk_skills_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_skills_category FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Arquivos .md / .txt são texto: o conteúdo vive no SQL como LONGTEXT.
-- Nenhum blob binário e nenhum storage externo é assumido.
CREATE TABLE IF NOT EXISTS files (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  skill_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL DEFAULT 'text/plain',
  size_bytes INT UNSIGNED NOT NULL DEFAULT 0,
  content LONGTEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  -- MySQL 5.5 / utf8mb4 index limit is 767 bytes: prefix the 255-char filename.
  UNIQUE KEY uq_files_skill_name (skill_id, file_name(160)),
  KEY ix_files_skill (skill_id),
  CONSTRAINT fk_files_skill FOREIGN KEY (skill_id) REFERENCES skills (id) ON DELETE CASCADE,
  CONSTRAINT fk_files_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS skill_tags (
  skill_id BIGINT UNSIGNED NOT NULL,
  tag_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (skill_id, tag_id),
  KEY ix_skill_tags_tag (tag_id),
  CONSTRAINT fk_skill_tags_skill FOREIGN KEY (skill_id) REFERENCES skills (id) ON DELETE CASCADE,
  CONSTRAINT fk_skill_tags_tag FOREIGN KEY (tag_id) REFERENCES tags (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS favorites (
  user_id BIGINT UNSIGNED NOT NULL,
  skill_id BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, skill_id),
  KEY ix_favorites_skill (skill_id),
  CONSTRAINT fk_favorites_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_favorites_skill FOREIGN KEY (skill_id) REFERENCES skills (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS views (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  skill_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NULL DEFAULT NULL,
  ip_hash VARCHAR(64) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_views_skill (skill_id),
  KEY ix_views_dedupe (skill_id, ip_hash, created_at),
  CONSTRAINT fk_views_skill FOREIGN KEY (skill_id) REFERENCES skills (id) ON DELETE CASCADE,
  CONSTRAINT fk_views_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket VARCHAR(191) NOT NULL,
  window_start DATETIME NOT NULL,
  hits INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (bucket, window_start)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- categorias padrão
-- ---------------------------------------------------------------------
INSERT IGNORE INTO categories (name, slug, description, icon, accent) VALUES
('AI Skills', 'ai-skills', 'Pacotes de instruções e habilidades para agentes.', 'sparkles', 'indigo'),
('Jailbreaks', 'jailbreaks', 'Prompts de contorno estudados como documento.', 'key-round', 'amber'),
('System Prompts', 'system-prompts', 'Instruções de sistema e personas completas.', 'terminal', 'violet'),
('Prompts Avançados', 'prompts-avancados', 'Técnicas de prompting e cadeias de raciocínio.', 'braces', 'cyan'),
('Agentes', 'agentes', 'Definições de agentes autônomos e multi-agente.', 'bot', 'emerald'),
('Workflows', 'workflows', 'Fluxos encadeados, automações e pipelines.', 'workflow', 'blue'),
('Configurações', 'configuracoes', 'Arquivos de configuração e ambientes.', 'settings-2', 'slate'),
('Snippets', 'snippets', 'Pedaços de código e funções reutilizáveis.', 'code-2', 'rose'),
('Experimental', 'experimental', 'Ferramentas e ideias em teste.', 'flask-conical', 'orange'),
('Documentos', 'documentos', 'Arquivos .md e .txt compartilhados.', 'file-text', 'slate');

-- ---------------------------------------------------------------------
-- tags padrão
-- ---------------------------------------------------------------------
INSERT IGNORE INTO tags (name, slug) VALUES
('markdown', 'markdown'),
('open-source', 'open-source'),
('prompt-engineering', 'prompt-engineering'),
('api', 'api'),
('automação', 'automacao'),
('segurança', 'seguranca'),
('pesquisa', 'pesquisa'),
('tutorial', 'tutorial'),
('agentes', 'agentes'),
('mcp', 'mcp'),
('rag', 'rag'),
('local', 'local'),
('llm', 'llm'),
('ferramenta', 'ferramenta'),
('experimental', 'experimental');
