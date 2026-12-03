import type { NextRequest } from "next/server";

export const runtime = "edge";

export function GET(req: NextRequest) {
  return new Response(req.headers.get("user-agent") ?? "", { headers: { "Content-Type": "text/plain" } });
}
