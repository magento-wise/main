import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "./ui/button";
import { Copy, Check } from "lucide-react";

type Props = { orgId: string; videoId: string; lang?: string };

export default function TranscriptEditor({ orgId, videoId, lang = "en" }: Props) {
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
      console.log('🔍 Loading transcript for video:', videoId, 'orgId:', orgId);
      
      // First, try to get the organization override
      const { data: overrideData, error: overrideError } = await supabase
        .from('youtube_org_transcript_overrides')
        .select('*')
        .eq('customer_id', orgId)
        .eq('video_id', videoId)
        .eq('language', lang)
        .single();

      if (overrideData) {
        console.log('✅ Found organization override');
        setText(overrideData.transcript || "");
        setMeta({ 
          scope: "override", 
          source: "organization_override",
          confidence: overrideData.confidence || 1.0 
        });
        return;
      }

      // If no override, try to get the master transcript
      const { data: masterData, error: masterError } = await supabase
        .from('youtube_transcript_master')
        .select('*')
        .eq('video_id', videoId)
        .eq('language', lang)
        .single();

      if (masterData) {
        console.log('✅ Found master transcript');
        setText(masterData.transcript || "");
        setMeta({ 
          scope: "master", 
          source: "youtube_api",
          confidence: masterData.confidence || 0.8 
        });
        return;
      }

      // If neither exists, it's missing
      console.log('❌ No transcript found');
      setMissing(true);
      setText("");
      setMeta({ scope: "new" }); // Indicate we're creating a new override
      
    } catch (error: any) {
      console.error('❌ Error loading transcript:', error);
      setError(error?.message || String(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [orgId, videoId, lang]);

  async function saveOverride() {
    setSaving(true);
    setError(null);
    
    try {
      console.log('💾 Saving transcript override for video:', videoId);
      
      // Upsert the override
      const { error } = await supabase
        .from('youtube_org_transcript_overrides')
        .upsert({
          customer_id: orgId,
          video_id: videoId,
          language: lang,
          transcript: text,
          confidence: 1.0, // Manual override has highest confidence
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });

      if (error) {
        throw error;
      }

      console.log('✅ Transcript override saved successfully');
      await load(); // refresh to show saved override
    } catch (error: any) {
      console.error('❌ Error saving override:', error);
      setError(error?.message || String(error));
    } finally {
      setSaving(false);
    }
  }

  async function deleteOverride() {
    setSaving(true);
    setError(null);
    
    try {
      console.log('🗑️ Deleting transcript override for video:', videoId);
      
      const { error } = await supabase
        .from('youtube_org_transcript_overrides')
        .delete()
        .eq('customer_id', orgId)
        .eq('video_id', videoId)
        .eq('language', lang);

      if (error) {
        throw error;
      }

      console.log('✅ Transcript override deleted successfully');
      await load(); // refresh to see master
    } catch (error: any) {
      console.error('❌ Error deleting override:', error);
      setError(error?.message || String(error));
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
            onClick={deleteOverride}
            disabled={saving}
          >
            {saving ? "Deleting…" : "Delete Override"}
          </Button>
        )}
      </div>
    </div>
  );
}
