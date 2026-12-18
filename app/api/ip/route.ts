export function GET(request: Request) {
  return Response.json({
    ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null,
  });
}
