// language: TypeScript, file: app/api/profile/avatar/route.ts, target: Next.js 15 Route Handler
// *An uploaded picture arrives as a base64 data URL, is verified by magic bytes, then written to
//  /public/avatars and only its path is stored in profiles.avatar_url — never the bytes.*

import { randomBytes } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { requireUser } from "@/lib/auth";
import { apiError, badRequest, jsonOk, noStore, readJson } from "@/lib/http";
import { getProfileByUser, setProfileAvatar } from "@/lib/queries";
import { avatarSchema } from "@/lib/validation";

export const runtime = "nodejs";

const AVATAR_DIR = path.join(process.cwd(), "public", "avatars");
const MAX_BYTES = 2 * 1024 * 1024;

type ImageKind = { ext: "png" | "jpg" | "webp"; mime: string };

/** Magic bytes decide the extension — a lying data URL prefix is not evidence. */
function sniff(buffer: Buffer): ImageKind | null {
  if (buffer.length > 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return { ext: "png", mime: "image/png" };
  }
  if (buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }
  if (
    buffer.length > 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { ext: "webp", mime: "image/webp" };
  }
  return null;
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const { dataUrl } = avatarSchema.parse(await readJson(request));

    const comma = dataUrl.indexOf(",");
    if (comma < 0) throw badRequest("Imagem inválida.");
    const buffer = Buffer.from(dataUrl.slice(comma + 1), "base64");

    if (buffer.length === 0) throw badRequest("Imagem vazia.");
    if (buffer.length > MAX_BYTES) throw badRequest("Imagem muito grande (máximo 2 MB).");

    const kind = sniff(buffer);
    if (!kind) throw badRequest("Formato não suportado. Use PNG, JPEG ou WEBP.");

    await mkdir(AVATAR_DIR, { recursive: true });
    const fileName = `${user.id}-${randomBytes(8).toString("hex")}.${kind.ext}`;
    await writeFile(path.join(AVATAR_DIR, fileName), buffer, { mode: 0o644 });

    const previous = (await getProfileByUser(user.id))?.avatar_url ?? null;
    const avatarUrl = `/avatars/${fileName}`;
    await setProfileAvatar(user.id, avatarUrl);

    // A imagem antiga do próprio usuário é lixo depois da troca — remove só se for nossa.
    if (previous && /^\/avatars\/\d+-[a-zA-Z0-9]+\.(png|jpe?g|webp)$/.test(previous)) {
      await unlink(path.join(process.cwd(), "public", previous)).catch(() => undefined);
    }

    return jsonOk({ ok: true, avatarUrl, mime: kind.mime, bytes: buffer.length });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE() {
  try {
    const user = await requireUser();
    const previous = (await getProfileByUser(user.id))?.avatar_url ?? null;
    await setProfileAvatar(user.id, null);
    if (previous && /^\/avatars\/\d+-[a-zA-Z0-9]+\.(png|jpe?g|webp)$/.test(previous)) {
      await unlink(path.join(process.cwd(), "public", previous)).catch(() => undefined);
    }
    return noStore(jsonOk({ ok: true, avatarUrl: null }));
  } catch (error) {
    return apiError(error);
  }
}
