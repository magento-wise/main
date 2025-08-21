const parse = (s?: string) => (s ? s.split(",").map(x => x.trim()) : []);
const ALLOW_LIST = new Set(
  parse(Deno.env.get("ALLOWED_ORIGINS")) // set via supabase secrets
);

// Check if origin matches any allowed pattern (including wildcards)
function isOriginAllowed(origin: string): boolean {
  if (ALLOW_LIST.size === 0) return true; // allow all in dev
  
  for (const allowed of ALLOW_LIST) {
    if (allowed === origin) return true;
    if (allowed.includes("*")) {
      // Handle wildcard domains like *.lovable.app
      const pattern = allowed.replace("*", "");
      if (origin.endsWith(pattern)) return true;
    }
  }
  return false;
}

// Dynamically allow only approved origins; fall back to localhost in dev
export function corsFor(req: Request) {
  const origin = req.headers.get("Origin") || "";
  const allow = isOriginAllowed(origin) ? origin : "";

  return {
    "access-control-allow-origin": allow || "http://localhost:5173",
    "access-control-allow-methods": "GET,POST,PUT,DELETE,OPTIONS",
    "access-control-allow-headers":
      "authorization, content-type, x-edge-admin-token",
    "vary": "Origin",
  };
}

// convenience for OPTIONS
export function preflight(req: Request) {
  return new Response(null, { status: 204, headers: corsFor(req) });
}
