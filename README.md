# larpcode

Plataforma de descoberta, publicação e download de recursos de IA (prompts, skills, agentes, personas e documentos), com identidade visual escura inspirada em `gambiarraapi.cloud`.

## Stack

- Next.js 15.5.29 (App Router, server components por padrão), React 19.1.1, TypeScript 5.9
- Tailwind CSS 3.4, lucide-react, react-markdown + rehype-sanitize + remark-gfm
- MySQL (`mysql2/promise`) com prepared statements; senha apenas via `DATABASE_URL`
- Sessões em cookie httpOnly assinadas com `jose`; senhas com `bcryptjs`
- Validação com `zod`; rate limit persistido em `rate_limits`
- Pool MySQL limitado a 2 conexões por processo (teto do provedor: 20 conexões simultâneas), singleton para sobreviver ao hot reload do Next dev

## Setup local

1. Instale dependências:

   ```bash
   npm install
   ```

2. Copie `.env.example` para `.env.local` e preencha:

   ```env
   DATABASE_URL=mysql://sql10841730:SUA_SENHA@sql10.freesqldatabase.com:3306/sql10841730
   AUTH_SECRET=<openssl rand -base64 48>
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

   A senha do banco **não** está em `sql10_freesqldatabase_com.sql`; obtenha-a no painel do provedor.
   Valores de exemplo (`HOST`, `USUARIO`, `SENHA`, `BANCO`, `SENHA_DO_PAINEL`, `GERE_COM_OPENSSL_RAND_BASE64_48`) são detectados na validação: a home mostra o painel de configuração em vez de tentar conectar e falhar com `getaddrinfo ENOTFOUND HOST`. Substitua todos antes de publicar.

3. Aplique as migrations uma vez no banco existente, **nesta ordem**:

   ```bash
   mysql -h sql10.freesqldatabase.com -u sql10841730 -p sql10841730 < sql/001_init.sql
   mysql -h sql10.freesqldatabase.com -u sql10841730 -p sql10841730 < sql/002_features.sql
   ```

   - `001_init.sql` cria as tabelas base e insere categorias/tags padrão com `IF NOT EXISTS` / `INSERT IGNORE`.
   - `002_features.sql` adiciona `profiles.avatar_url`, as colunas de moderação em `skills` e cria `admin_keys`, `ip_bans` e `moderation_log`.
   - Nenhuma migration apaga tabelas ou substitui dados. Em MySQL 5.5, `ALTER TABLE ... ADD COLUMN` não tem `IF NOT EXISTS`: se uma coluna já existir, remova apenas essa linha do arquivo antes de executar. As colunas já aplicadas podem ser conferidas com `SHOW COLUMNS FROM profiles;` e `SHOW COLUMNS FROM skills;`.

4. Crie a primeira key de administração (uma única vez; necessária para entrar em `/admin`):

   ```bash
   npm run admin:key -- "Admin inicial"
   ```

   Guarde o `ADMIN_KEY` exibido — o texto claro aparece só neste comando.

5. Rode:

   ```bash
   npm run dev
   ```

## Comandos

| comando | efeito |
|---|---|
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` | build de produção (inclui checagem de tipos) |
| `npm run start` | serve o build de produção |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run admin:key -- "Nome"` | gera a primeira key de admin (uma vez; só o hash vai ao banco) |

## Estrutura

```
app/
  layout.tsx, page.tsx, loading.tsx, error.tsx, not-found.tsx, globals.css
  explorar/, categorias/, login/, registrar/, publicar/, favoritos/
  u/[username]/, u/[username]/editar/, s/[slug]/, s/[slug]/editar/
  admin/                    console de moderação, bans e keys (noindex)
  api/                      route handlers (auth, skills, files, favoritos,
                            profile, profile/avatar, admin/*)
components/                header, footer, cards, forms, listas, viewer Markdown,
                           ações, avatar, admin-console
lib/                       env, db, auth, queries, validation, rate-limit,
                           upload, http, utils, types
public/larpcode_simbol.png  símbolo exibido à esquerda de "larpcode" no topo
public/avatars/             fotos de perfil gravadas no servidor (criado sob demanda)
sql/001_init.sql           schema + categorias/tags padrão
sql/002_features.sql       avatar, moderação, admin por key, ban por IP
```

## Banco de dados

| tabela | papel |
|---|---|
| `users`, `sessions` | credenciais e sessões revogáveis |
| `profiles` | perfil público (bio, links, `accent`, `avatar_url`) |
| `categories`, `tags`, `skill_tags` | taxonomia |
| `skills` | publicação: título, resumo, `content LONGTEXT`, `status`, contadores |
| `files` | anexos `.md`/`.txt` como texto (`LONGTEXT`), sem blob |
| `favorites` | relação usuário ↔ publicação |
| `views` | views com dedupe por `ip_hash`/hora |
| `rate_limits` | janelas de rate limit por bucket |
| `admin_keys` | keys de admin: só `key_hash` (sha256), texto claro devolvido uma vez |
| `ip_bans` | banimentos por hash de IP, com motivo e expiração |
| `moderation_log` | auditoria das decisões de aprovação/rejeição |

Índices cobrem busca por autor, categoria, data, views, favoritos, status e dedupe de views. Chaves estrangeiras usam `CASCADE` / `SET NULL` adequados. Todo texto permanece em `LONGTEXT` no MySQL — não há storage externo de conteúdo.

## Funcionalidades

- **Tema dark**: base `#08080a`, acento `#6366f1`, animações de entrada e pulso suave, com respeito a `prefers-reduced-motion`.
- **Foto de perfil**: PNG/JPEG/WEBP de até 2 MB. O navegador envia um data URL, a API valida os magic bytes e grava o arquivo em `public/avatars/`; o banco guarda apenas `/avatars/<userId>-<hex>.<ext>`. Editar em `/u/<username>/editar`.
- **Exclusão autoral**: o autor (ou admin) pode editar e excluir suas publicações; a API refaz a verificação de propriedade.
- **Moderação pré-publicação**: posts novos entram como `pending` e só aparecem no acervo após aprovação. Editar um post aprovado o devolve para `pending`. Autor e admin veem o próprio post com aviso de status e motivo da rejeição; o público nunca vê `pending`/`rejected`. Posts antigos permanecem `approved` (default da coluna).
- **Admin por key**: gere keys em `/admin` (formato `larp_<48 hex>`). O texto claro é exibido uma única vez; só o hash é persistido. Para entrar como admin, use o login normal em `/login` com usuário `admin` e a key no campo de senha — não existe aba separada de admin. A conta-sistema `admin` é provisionada/atualizada no primeiro login com uma key válida.

### Primeira key de administração

Como as keys só podem ser geradas por quem já é admin, crie a primeira fora da aplicação, no mesmo ambiente em que está o `.env.local`:

```bash
npm run admin:key -- "Admin inicial"
```

O comando imprime a key uma única vez (`ADMIN_KEY=larp_...`) e grava apenas o sha256 em `admin_keys`. Use-a em `/login` → **Entrar com key**. Depois, em `/admin` → **Keys**, gere uma nova e revogue a inicial para eliminar o texto claro do histórico do terminal. Sem esse bootstrap, o painel `/admin` fica inacessível — o login por key não aceita senha.
- **Ban por IP**: o console de admin permite banir por IP ou por hash pronto, com motivo e expiração (ou permanente). O IP é sempre armazenado como `sha256(AUTH_SECRET:ip)`; a checagem acontece antes de qualquer credencial no login. Bans podem ser expirados, reativados e removidos.

## Segurança

- Todo input passa por schemas `zod`; queries usam prepared statements.
- Editar/excluir exige sessão e propriedade (ou `role = "admin"`), verificado novamente na API.
- Rotas de admin exigem `requireAdmin()` (403 para qualquer outro papel) e têm rate limit próprio (keys 10/h, bans 30/h) com `noStore`.
- Markdown é sanitizado (`rehype-sanitize`); links externos recebem `noopener noreferrer nofollow`.
- Upload de anexos aceita só `.md`/`.txt`; upload de avatar aceita só PNG/JPEG/WEBP com verificação de magic bytes; ambos têm limite de tamanho.
- Login/registro/publicação/favoritos têm rate limit por IP-hash ou usuário; login usa 12 tentativas/15 min por IP.
- Credenciais, keys e IPs em claro nunca chegam ao bundle client nem ao banco.
- Conteúdo publicado (inclusive jailbreaks/personas) é tratado como material de estudo: renderizado como texto, nunca executado.

## Desempenho

- Componentes server-side chamam `lib/queries` diretamente, sem camada HTTP interna.
- Páginas principais usam `dynamic = "force-dynamic"` para refletir o estado do banco sem stale cache.
- Contagens de categorias são agregadas em uma única query (sem N+1).
- Pool de conexões limitado a 2 (respeita `max_user_connections=20` do MySQL 5.5), com fila de 100 e `idleTimeout` de 5 minutos. O pool é singleton por processo para não duplicar conexões a cada hot reload do Next dev.
- O símbolo e as fotos usam `next/image` com `unoptimized` (arquivos locais em `public/`) e `priority` no header.

## Vercel

1. Importe o repositório sem alterar o root (`D:\Larpcode` → raiz do projeto).
2. Configure **todas** as variáveis abaixo em Project Settings → Environment Variables (Production, Preview e Development, conforme necessário):

   | variável | descrição |
   |---|---|
   | `DATABASE_URL` | `mysql://usuario:senha@sql10.freesqldatabase.com:3306/sql10841730` — obter senha no painel do provedor |
   | `AUTH_SECRET` | segredo de 64+ caracteres (`openssl rand -base64 48`); também deriva o hash dos IPs banidos |
   | `NEXT_PUBLIC_SITE_URL` | URL pública final, sem barra no fim (ex.: `https://larpcode.dev`) |

   Nunca marque `DATABASE_URL` ou `AUTH_SECRET` como variáveis públicas.
3. Build command padrão: `npm run build`. Output: `.next`. Runtime: Node.js (as rotas usam `runtime = "nodejs"` por causa do `mysql2`).
4. Aplique `sql/001_init.sql` e `sql/002_features.sql` manualmente no banco antes do primeiro deploy.
5. Atenção: em Vercel o filesystem é somente leitura em runtime, então `public/avatars/` não aceita uploads. Para usar fotos de perfil na nuvem, grave em um storage persistente (por exemplo, um bucket de objetos) e ajuste `app/api/profile/avatar/route.ts`; em servidor próprio com disco gravável, a implementação atual já funciona.

Build local verificado: `npm run typecheck`, `npm run build` e a verificação de funções puras (`larpcode-verify.cjs`, 24 assertions) passam sem erros.
