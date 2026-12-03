import type { NextRequest } from "next/server";

export const runtime = "edge";

export function GET(req: NextRequest) {
  return Response.json({ agent: req.headers.get("user-agent") });
}
