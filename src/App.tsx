import TranscriptLab from "./dev/TranscriptLab";

export default function App() {
  // Your known org:
  const orgId = "543ee13b-2aee-46c0-bfde-c3ec127f6af0";
  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="text-xl font-semibold p-4">Transcript Lab</h1>
      <TranscriptLab orgId={orgId} />
    </div>
  );
}
