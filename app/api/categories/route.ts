// language: TypeScript, file: app/api/categories/route.ts, target: Next.js 15

import { apiError, jsonOk } from "@/lib/http";
import { getCategories } from "@/lib/queries";

export const runtime = "nodejs";

export async function GET() {
  try {
    return jsonOk({ categories: await getCategories() });
  } catch (error) {
    return apiError(error);
  }
}
