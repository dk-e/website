import type { NextRequest } from "next/server";

export const runtime = "edge";

export function GET(req: NextRequest) {
  return new Response(req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "", { headers: { "Content-Type": "text/plain" } });
}
