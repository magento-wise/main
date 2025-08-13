import { useEffect, useState } from "react";
import { youtubeAPI } from "../lib/api";

export default function OrgVideosSmoke({ orgId }: { orgId: string }) {
  const [out, setOut] = useState("loading...");
  useEffect(() => {
    (async () => {
      try {
        const data = await youtubeAPI.listOrgVideos(orgId, { limit: 3 });
        setOut(JSON.stringify(data, null, 2));
      } catch (e: any) {
        setOut(`Error: ${e.message}`);
      }
    })();
  }, [orgId]);
  return (
    <pre style={{ whiteSpace: "pre-wrap", background: "#111", color: "#0f0", padding: 12, borderRadius: 8 }}>
      {out}
    </pre>
  );
}
