export function GET(request: Request) {
  return new Response(request.headers.get("user-agent") ?? "", {
    headers: { "Content-Type": "text/plain" },
  });
}
