// language: TypeScript, file: app/api/tags/route.ts, target: Next.js 15

import { apiError, jsonOk } from "@/lib/http";
import { getPopularTags, getTags } from "@/lib/queries";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") ?? 40) || 40));
    const popular = url.searchParams.get("popular") === "1";
    const tags = popular ? await getPopularTags(limit) : await getTags(limit);
    return jsonOk({ tags });
  } catch (error) {
    return apiError(error);
  }
}
