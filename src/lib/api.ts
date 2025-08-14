import { bearer } from "./auth";

async function getAuthHeader() {
  try {
    return { Authorization: await bearer() };
  } catch {
    return { Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}` };
  }
}

const BASE = import.meta.env.VITE_API_URL!;
const ADMIN = import.meta.env.VITE_EDGE_ADMIN_TOKEN;

const withAdmin = (h: Record<string,string>) =>
  ADMIN ? { ...h, "x-edge-admin-token": ADMIN } : h;

export const youtubeAPI = {
  async getTranscript(orgId: string, videoId: string, lang = "en", options: { admin?: boolean } = {}) {
    const url = new URL(`${BASE}/youtube-transcripts`);
    url.searchParams.set("orgId", orgId);
    url.searchParams.set("videoId", videoId);
    url.searchParams.set("lang", lang);

    // use user session if present, else anon (your existing getAuthHeader handles this)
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
};
