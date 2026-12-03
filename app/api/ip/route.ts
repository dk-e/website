import type { NextRequest } from "next/server";

export const runtime = "edge";

export function GET(req: NextRequest) {
  return Response.json({ ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null });
}
