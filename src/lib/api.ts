import { bearer } from "./auth";

const BASE = (
  import.meta.env.VITE_API_URL ??
  `${import.meta.env.VITE_SUPABASE_URL}/functions/v1`
).replace(/\/+$/, "");

const EDGE_TOKEN = import.meta.env.VITE_EDGE_ADMIN_TOKEN;

async function req(
  path: string,
  opts: { method?: string; query?: Record<string, any>; body?: any; admin?: boolean } = {}
) {
  const method = opts.method ?? "GET";
  const qs = opts.query
    ? "?" +
      new URLSearchParams(
        Object.entries(opts.query)
          .filter(([, v]) => v !== undefined && v !== null)
          .map(([k, v]) => [k, String(v)])
      ).toString()
    : "";
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: await bearer(),
  };
  if (opts.admin && EDGE_TOKEN) headers["x-edge-admin-token"] = EDGE_TOKEN;

  const res = await fetch(`${BASE}${path}${qs}`, {
    method,
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });

  const text = await res.text();
  let json: any;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(`Non-JSON response (${res.status}): ${text.slice(0, 200)}`);
  }
  if (!res.ok) throw new Error(json?.error || json?.message || `HTTP ${res.status}`);
  return json;
}

export const youtubeAPI = {
  listOrgVideos(orgId: string, opt: { status?: string; limit?: number; offset?: number } = {}) {
    return req("/youtube-org-videos", { query: { orgId, ...opt } });
  },
  upsertVideoAdmin(payload: { video_id: string; channel_id: string; title?: string; description?: string }) {
    return req("/youtube-upsert-master", { method: "POST", body: payload, admin: true });
  },
  getTranscript(orgId: string, videoId: string, lang = "en") {
    return req("/youtube-transcripts", { query: { orgId, videoId, lang } });
  },
  saveOverride(payload: { organization_id: string; video_id: string; language: string; transcript: string; confidence?: number }) {
    return req("/youtube-transcripts/override", { method: "PUT", body: payload });
  },
};
