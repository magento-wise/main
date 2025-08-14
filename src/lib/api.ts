import { getAuthHeader, isAdmin } from "./auth";

const BASE = import.meta.env.VITE_API_URL || "https://placeholder.supabase.co/functions/v1";
const ADMIN = import.meta.env.VITE_EDGE_ADMIN_TOKEN;

const withAdmin = (h: Record<string,string>) =>
  isAdmin && ADMIN ? { ...h, "x-edge-admin-token": ADMIN } : h;

export const youtubeAPI = {
  async getTranscript(orgId: string, videoId: string, lang = "en", options: { admin?: boolean } = {}) {
    const url = new URL(`${BASE}/youtube-transcripts`);
    url.searchParams.set("orgId", orgId);
    url.searchParams.set("videoId", videoId);
    url.searchParams.set("lang", lang);

    const headers = options.admin ? withAdmin(await getAuthHeader()) : await getAuthHeader();
    const res = await fetch(url.toString(), { headers });
    if (res.status === 404) throw new Error("404 Transcript not found");
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },

  async saveOverride(orgId: string, videoId: string, lang: string, transcript: string, confidence = 0.99) {
    const res = await fetch(`${BASE}/youtube-transcripts/override`, {
      method: "PUT",
      headers: withAdmin({
        "Content-Type": "application/json",
        ...(await getAuthHeader()),
      }),
      body: JSON.stringify({ organization_id: orgId, video_id: videoId, language: lang, transcript, confidence })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },

  async listOrgVideos(orgId: string, opt: { status?: string; limit?: number; offset?: number } = {}) {
    const params = new URLSearchParams();
    params.set("orgId", orgId);
    if (opt.status) params.set("status", opt.status);
    params.set("limit", String(opt.limit ?? 5));
    params.set("offset", String(opt.offset ?? 0));
    return fetch(`${BASE}/youtube-org-videos?${params.toString()}`, { 
      headers: withAdmin(await getAuthHeader()) 
    }).then(res => {
      if (!res.ok) throw new Error(res.statusText);
      return res.json();
    });
  },

  async upsertVideoAdmin(payload: { video_id: string; channel_id: string; title?: string; description?: string }) {
    return fetch(`${BASE}/youtube-upsert-master`, {
      method: "POST",
      headers: withAdmin({ 
        "Content-Type": "application/json", 
        ...(await getAuthHeader()) 
      }),
      body: JSON.stringify(payload),
    }).then(res => {
      if (!res.ok) throw new Error(res.statusText);
      return res.json();
    });
  },

  async deleteOverride(orgId: string, videoId: string, lang = "en") {
    const res = await fetch(`${BASE}/youtube-transcripts/override`, {
      method: "DELETE",
      headers: withAdmin({
        "Content-Type": "application/json",
        ...(await getAuthHeader()),
      }),
      body: JSON.stringify({ organization_id: orgId, video_id: videoId, language: lang }),
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },
};
