import { useEffect, useState } from "react";
import { youtubeAPI } from "../lib/api";

type Props = { orgId: string; videoId: string; lang?: string };

export default function TranscriptEditor({ orgId, videoId, lang = "en" }: Props) {
  const [loading, setLoading] = useState(true);
  const [scope, setScope] = useState<"master" | "override" | null>(null);
  const [confidence, setConfidence] = useState<number | undefined>(undefined);
  const [text, setText] = useState("");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    youtubeAPI
      .getTranscript(orgId, videoId, lang)
      .then((r) => {
        if (!mounted) return;
        setText(r.transcript || "");
        setScope(r.scope);
        setConfidence(typeof r.confidence === "number" ? r.confidence : undefined);
        setDirty(false);
      })
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
    return () => { mounted = false; };
  }, [orgId, videoId, lang]);

  async function onSave() {
    try {
      setSaving(true);
      setError(null);
      await youtubeAPI.saveTranscriptOverride(orgId, videoId, lang, text, confidence);
      setScope("override");
      setDirty(false);
      setSavedAt(new Date().toLocaleString());
    } catch (e: any) {
      setError(e?.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="p-4 text-sm text-gray-600">Loading transcript…</div>;
  if (error) return <div className="p-4 text-sm text-red-600">Error: {error}</div>;

  return (
    <div className="p-4 space-y-3 max-w-3xl">
      <div className="flex items-center gap-2">
        <span className="text-xs rounded-full px-2 py-1 bg-gray-200">
          Scope: <b>{scope}</b>
        </span>
        {savedAt && <span className="text-xs text-gray-500">Saved: {savedAt}</span>}
      </div>

      <textarea
        value={text}
        onChange={(e) => { setText(e.target.value); setDirty(true); }}
        rows={14}
        className="w-full rounded-lg border border-gray-300 p-3 focus:outline-none focus:ring"
        placeholder="Transcript text…"
      />

      <div className="flex items-center gap-3">
        <label className="text-sm text-gray-600">Confidence</label>
        <input
          type="number" min={0} max={1} step={0.01}
          value={confidence ?? ""}
          onChange={(e) => {
            const v = e.target.value === "" ? undefined : Number(e.target.value);
            setConfidence(v); setDirty(true);
          }}
          className="w-24 rounded border border-gray-300 p-2"
          placeholder="0.99"
        />
        <button
          onClick={onSave}
          disabled={saving || !dirty}
          className={`px-4 py-2 rounded-lg text-white ${saving || !dirty ? "bg-gray-400" : "bg-blue-600 hover:bg-blue-700"}`}
        >
          {saving ? "Saving…" : "Save override"}
        </button>
      </div>
    </div>
  );
}
