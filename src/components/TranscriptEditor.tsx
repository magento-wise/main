import { useEffect, useState } from "react";
import { youtubeAPI } from "../lib/api";
import { Button } from "./ui/button";
import { Copy, Check } from "lucide-react";

type Props = { orgId: string; videoId: string; lang?: string };

export default function TranscriptEditor({ orgId, videoId, lang = "en" }: Props) {
  const adminDefault = import.meta.env.DEV && !!import.meta.env.VITE_EDGE_ADMIN_TOKEN;
  const [useAdmin, setUseAdmin] = useState(adminDefault);
  const [text, setText] = useState("");
  const [meta, setMeta] = useState<{ scope?: string; source?: string; confidence?: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false); // true when 404 / not found
  const [copied, setCopied] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    setMissing(false);
    try {
      const data = await youtubeAPI.getTranscript(orgId, videoId, lang, { admin: useAdmin });
      // expect data like { transcript, language, source, confidence, scope, editable }
      setText(data.transcript ?? "");
      setMeta({ scope: data.scope, source: data.source, confidence: data.confidence });
    } catch (e: any) {
      const msg = String(e?.message || e);
      // Treat 404 / "not found" as "missing transcript" state
      if (msg.includes("404") || msg.toLowerCase().includes("not found")) {
        setMissing(true);
        setText("");
        setMeta({ scope: "new" }); // Indicate we're creating a new override
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [orgId, videoId, lang, useAdmin]);

  async function saveOverride() {
    setSaving(true);
    setError(null);
    try {
      await youtubeAPI.saveOverride(orgId, videoId, lang, text);
      await load(); // refresh to show saved override
    } catch (e: any) {
      setError(String(e?.message || e));
    } finally {
      setSaving(false);
    }
  }

  async function copyToClipboard() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  }

  if (loading) return <div className="p-4 text-sm">Loading transcript…</div>;
  if (error)   return <div className="p-4 text-sm text-red-600">Error: {error}</div>;

  return (
    <div className="p-4 space-y-3">
      <div className="text-sm text-gray-500">
        <div><b>Video:</b> {videoId}</div>
        <div><b>Lang:</b> {lang}</div>
        {meta?.scope && <div><b>Scope:</b> {meta.scope}</div>}
        {meta?.source && <div><b>Source:</b> {meta.source}</div>}
        {typeof meta?.confidence === "number" && <div><b>Confidence:</b> {meta.confidence}</div>}
        {adminDefault && (
          <div className="mt-2">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={useAdmin}
                onChange={(e) => setUseAdmin(e.target.checked)}
                className="rounded"
              />
              <span>Use admin token (dev only)</span>
            </label>
          </div>
        )}
      </div>

      {missing && (
        <div className="text-sm p-2 rounded bg-amber-50 border border-amber-200">
          No transcript found for this video. Create an organization override below.
        </div>
      )}
      
      {meta?.scope === "new" && (
        <div className="text-sm p-2 rounded bg-blue-50 border border-blue-200">
          Creating a new organization override for this video.
        </div>
      )}

      <div className="relative">
        <textarea
          className="w-full h-64 p-2 border rounded"
          placeholder={missing ? "Type your override transcript here…" : "Edit transcript…"}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {text && (
          <Button
            size="sm"
            variant="outline"
            onClick={copyToClipboard}
            className="absolute top-2 right-2"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          </Button>
        )}
      </div>

      <div className="flex gap-2">
        <Button
          onClick={saveOverride}
          disabled={saving || (!missing && text.trim() === "")}
        >
          {missing || meta?.scope === "new" ? (saving ? "Saving…" : "Save Override") : (saving ? "Saving…" : "Save")}
        </Button>
        <Button variant="outline" onClick={load}>
          Reload
        </Button>
        {meta?.scope === "override" && (
          <Button
            variant="destructive"
            onClick={async () => {
              setSaving(true);
              try {
                await youtubeAPI.deleteOverride(orgId, videoId, lang);
                await load(); // refresh to see master
              } catch (e: any) {
                setError(String(e?.message || e));
              } finally {
                setSaving(false);
              }
            }}
            disabled={saving}
          >
            {saving ? "Deleting…" : "Delete Override"}
          </Button>
        )}
      </div>
    </div>
  );
}
