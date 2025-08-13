// src/dev/OrgVideosList.tsx
import { useEffect, useState } from "react";
import { youtubeAPI } from "../lib/api";

type Props = {
  orgId: string;
  onPick: (videoId: string) => void;
  status?: string;
};

export default function OrgVideosList({ orgId, onPick, status }: Props) {
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setErr("");
      try {
        const res = await youtubeAPI.listOrgVideos(orgId, { status, limit: 20 });
        setData(res);
      } catch (e: any) {
        setErr(e.message || String(e));
      } finally {
        setLoading(false);
      }
    })();
  }, [orgId, status]);

  return (
    <div style={{ padding: 16, borderRight: "1px solid #222", minWidth: 340 }}>
      <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Org Videos</h3>
      {loading && <div>Loading…</div>}
      {err && <div style={{ color: "#b00", whiteSpace: "pre-wrap" }}>Error: {err}</div>}
      <div style={{ display: "grid", gap: 8 }}>
        {data?.data?.map((row: any) => {
          const v = row.youtube_video_master ?? {};
          const title = v.title || row.video_id;
          return (
            <button
              key={row.id}
              onClick={() => onPick(row.video_id)}
              style={{
                textAlign: "left",
                padding: 10,
                borderRadius: 8,
                background: "#161616",
                border: "1px solid #2a2a2a",
                color: "#ddd",
                cursor: "pointer",
              }}
              title={row.video_id}
            >
              <div style={{ fontWeight: 600, marginBottom: 4 }}>{title}</div>
              <div style={{ fontSize: 12, opacity: 0.8 }}>
                {row.video_id} • {row.status}
              </div>
            </button>
          );
        })}
        {!loading && !err && (!data || data?.data?.length === 0) && (
          <div style={{ opacity: 0.7 }}>No videos yet.</div>
        )}
      </div>
    </div>
  );
}
