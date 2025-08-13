// src/dev/TranscriptLab.tsx
import { useState } from "react";
import OrgVideosList from "./OrgVideosList";
import TranscriptEditor from "../components/TranscriptEditor";

const ORG_ID = "543ee13b-2aee-46c0-bfde-c3ec127f6af0";

export default function TranscriptLab() {
  const [videoId, setVideoId] = useState<string | null>(null);

  return (
    <div style={{ display: "flex", minHeight: "70vh", fontFamily: "Inter, system-ui, sans-serif" }}>
      <OrgVideosList orgId={ORG_ID} onPick={setVideoId} />
      <div style={{ flex: 1, padding: 16 }}>
        <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 12 }}>
          Transcript Editor
        </h2>
        {!videoId ? (
          <div style={{ opacity: 0.7 }}>Pick a video from the left list.</div>
        ) : (
          <TranscriptEditor orgId={ORG_ID} videoId={videoId} lang="en" />
        )}
      </div>
    </div>
  );
}
