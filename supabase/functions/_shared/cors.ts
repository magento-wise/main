const parse = (s?: string) => (s ? s.split(",").map(x => x.trim()) : []);
const ALLOW_LIST = new Set(
  parse(Deno.env.get("ALLOWED_ORIGINS")) // set via supabase secrets
);

// Dynamically allow only approved origins; fall back to localhost in dev
export function corsFor(req: Request) {
  const origin = req.headers.get("Origin") || "";
  const allow =
    ALLOW_LIST.size > 0
      ? (origin && ALLOW_LIST.has(origin) ? origin : "")
      : origin; // allow dev when no list set

  return {
    "access-control-allow-origin": allow || "http://localhost:5173",
    "access-control-allow-methods": "GET,POST,PUT,OPTIONS",
    "access-control-allow-headers":
      "authorization, content-type, x-edge-admin-token",
    "vary": "Origin",
  };
}

// convenience for OPTIONS
export function preflight(req: Request) {
  return new Response(null, { status: 204, headers: corsFor(req) });
}
