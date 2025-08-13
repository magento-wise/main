// src/dev/OrgVideosSmoke.tsx
import { useEffect, useState } from "react";
import { youtubeAPI } from "../lib/api";

export default function OrgVideosSmoke({ orgId }: { orgId: string }) {
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setErr("");
      try {
        const res = await youtubeAPI.listOrgVideos(orgId, { limit: 5 });
        setData(res);
      } catch (e: any) {
        setErr(e.message || String(e));
      } finally {
        setLoading(false);
      }
    })();
  }, [orgId]);

  return (
    <div style={{ padding: 16, fontFamily: "Inter, system-ui, sans-serif" }}>
      <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>
        Org Videos (Smoke)
      </h2>
      {loading && <div>Loading…</div>}
      {!!err && <div style={{ color: "#b00", whiteSpace: "pre-wrap" }}>Error: {err}</div>}
      {!!data && (
        <pre
          style={{
            background: "#111",
            color: "#0f0",
            padding: 12,
            borderRadius: 6,
            overflow: "auto",
            maxHeight: 420,
          }}
        >
          {JSON.stringify(data, null, 2)}
        </pre>
      )}
    </div>
  );
}
