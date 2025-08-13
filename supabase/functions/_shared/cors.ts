export function allowOrigin(req: Request) {
  const origin = req.headers.get('origin') ?? ''
  const allow = new Set([
    'http://localhost:5173','http://127.0.0.1:5173',
    'http://localhost:5179','http://127.0.0.1:5179',
    'http://localhost:8080','http://127.0.0.1:8080',
    'https://authorityrank.app'
  ])
  return allow.has(origin) ? origin : 'http://localhost:5179'
}
export function withCORS(req: Request, init: ResponseInit = {}, body?: BodyInit | null) {
  const headers = new Headers(init.headers || {})
  headers.set('access-control-allow-origin', allowOrigin(req))
  headers.set('access-control-allow-headers','authorization, content-type, x-edge-admin-token')
  headers.set('access-control-allow-methods','GET,POST,PUT,OPTIONS')
  headers.set('access-control-allow-credentials','true')
  return new Response(body ?? null, { ...init, headers })
}
export function okJSON(req: Request, data: unknown, status = 200) {
  return withCORS(req, { status, headers: { 'content-type': 'application/json' } }, JSON.stringify(data))
}
export function badJSON(req: Request, data: unknown, status = 400) {
  return okJSON(req, data, status)
}
