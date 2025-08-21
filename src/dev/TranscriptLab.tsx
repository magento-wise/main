import { useState } from "react";
import OrgVideosList from "./OrgVideosList";
import TranscriptEditor from "../components/TranscriptEditor";

type Props = { orgId: string };

export default function TranscriptLab({ orgId }: Props) {
  const [picked, setPicked] = useState<string | null>(null);

  return (
    <div className="grid md:grid-cols-2 gap-4 p-4">
      <div className="border rounded">
        <div className="p-3 font-semibold text-sm">Org Videos</div>
        <OrgVideosList orgId={orgId} onPick={setPicked} />
      </div>
      <div className="border rounded">
        <div className="p-3 font-semibold text-sm">Transcript Editor</div>
        {picked ? (
          <TranscriptEditor orgId={orgId} videoId={picked} />
        ) : (
          <div className="p-4 text-sm opacity-70">Pick a video to edit transcript…</div>
        )}
      </div>
    </div>
  );
}
