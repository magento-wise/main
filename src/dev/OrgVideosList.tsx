import { useEffect, useState } from "react";
import { youtubeAPI } from "../lib/api";

type Props = {
  orgId: string;
  onPick: (videoId: string) => void;
  limit?: number;
};

export default function OrgVideosList({ orgId, onPick, limit = 10 }: Props) {
  const [rows, setRows] = useState<any[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setErr(null);
    youtubeAPI.listOrgVideos(orgId, { limit, offset: 0 })
      .then((res) => { if (mounted) setRows(res?.data ?? []); })
      .catch((e) => setErr(e?.message ?? String(e)))
      .finally(() => setLoading(false));
    return () => { mounted = false; };
  }, [orgId, limit]);

  if (loading) return <div className="p-3 text-sm opacity-80">Loading org videos…</div>;
  if (err) return <div className="p-3 text-sm text-red-600">Error: {err}</div>;

  return (
    <div className="p-3 space-y-2">
      {rows.length === 0 && <div className="text-sm opacity-70">No rows.</div>}
      {rows.map((r) => {
        const v = r.youtube_video_master ?? {};
        const title = v.title ?? r.video_id;
        return (
          <button
            key={r.id}
            onClick={() => onPick(r.video_id)}
            className="block w-full text-left border rounded p-2 hover:bg-gray-50"
          >
            <div className="text-sm font-medium">{title}</div>
            <div className="text-xs opacity-70">video_id: {r.video_id}</div>
          </button>
        );
      })}
    </div>
  );
}
