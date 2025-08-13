// src/lib/api.ts
import { getAuthHeader } from "./auth";

const API_BASE = import.meta.env.VITE_API_URL!;
const EDGE_TOKEN = import.meta.env.VITE_EDGE_ADMIN_TOKEN; // dev-only helper

async function request(path: string, init: RequestInit = {}) {
  const headers: Record<string, string> = {
    "content-type": "application/json",
  };

  // Prefer real user JWT if logged in; otherwise send anon key so the function
  // has an Authorization header (some setups require *a* Bearer token).
  try {
    Object.assign(headers, await getAuthHeader());
  } catch {
    const anon = import.meta.env.VITE_SUPABASE_ANON_KEY!;
    headers["Authorization"] = `Bearer ${anon}`;
  }

  if (EDGE_TOKEN) headers["x-edge-admin-token"] = EDGE_TOKEN; // dev-only

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { ...headers, ...(init.headers as any) },
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export const youtubeAPI = {
  listOrgVideos: (orgId: string, q: { status?: string; limit?: number; offset?: number } = {}) => {
    const params = new URLSearchParams();
    params.set("orgId", orgId);
    if (q.status) params.set("status", q.status);
    params.set("limit", String(q.limit ?? 5));
    params.set("offset", String(q.offset ?? 0));
    return request(`/youtube-org-videos?${params.toString()}`);
  },

  getTranscript: (orgId: string, videoId: string, lang = "en") =>
    request(`/youtube-transcripts?orgId=${orgId}&videoId=${videoId}&lang=${lang}`),

  saveOverride: (payload: {
    organization_id: string;
    video_id: string;
    language: string;
    transcript: string;
    confidence?: number;
  }) =>
    request(`/youtube-transcripts/override`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
};
