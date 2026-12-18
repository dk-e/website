export function GET(request: Request) {
  return new Response(
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "",
    {
      headers: { "Content-Type": "text/plain" },
    },
  );
}
