import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Play, ExternalLink, X, Check } from "lucide-react";
import { CleanApprovalService } from "@/services/CleanApprovalService";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export type PreviewStatus = "pending" | "processing" | "approved" | "rejected";

export interface ArticlePreviewCardProps {
  id: string;
  channel_name?: string | null;
  video_title?: string | null;
  video_url?: string | null;
  youtube_thumbnail_url?: string | null;
  suggested_title: string;
  summary: string;
  strategic_value: string;
  strategic_fit?: string | null;
  created_at?: string | null;
  status: PreviewStatus;
  onOpen?: (id: string) => void;
}

const statusColor: Record<PreviewStatus, string> = {
  pending: "bg-yellow-500/20 text-yellow-300",
  processing: "bg-orange-500/20 text-orange-300",
  approved: "bg-emerald-500/20 text-emerald-300",
  rejected: "bg-red-500/20 text-red-300",
};

export function ArticlePreviewCard(props: ArticlePreviewCardProps) {
  const {
    id,
    channel_name,
    video_title,
    video_url,
    youtube_thumbnail_url,
    suggested_title,
    summary,
    strategic_value,
    strategic_fit,
    created_at,
    status,
    onOpen,
  } = props;

  const { user } = useAuth();
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [isRejecting, setIsRejecting] = React.useState(false);

  const handleGenerateFullArticle = async () => {
    if (!user) {
      console.error('No user found');
      toast.error('User not authenticated');
      return;
    }

    console.log('🚀 Starting Generate Full Article for preview:', id);
    setIsGenerating(true);
    
    try {
      const result = await CleanApprovalService.approveAndGenerate(id, user.id);
      console.log('✅ Generate Full Article result:', result);
      
      if (result.success) {
        console.log('✅ Full article generation started:', result);
        toast.success('Article generation started! 🎉', {
          description: 'AI is now creating your full article...'
        });
        // Optionally trigger a refetch of the data
        if (onOpen) {
          onOpen(id);
        }
      } else {
        console.error('❌ Generate Full Article failed:', result.message);
        toast.error('Failed to generate article', {
          description: result.message || 'Unknown error occurred'
        });
      }
    } catch (error: any) {
      console.error('❌ Error generating full article:', error);
      toast.error('Generation failed', {
        description: error.message || 'An unexpected error occurred'
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRejectArticle = async () => {
    if (!user) {
      console.error('No user found');
      toast.error('User not authenticated');
      return;
    }

    console.log('🚫 Starting reject for preview:', id);
    setIsRejecting(true);
    
    try {
      // Update the preview status to rejected
      const { error } = await supabase
        .from('article_previews')
        .update({ status: 'rejected' })
        .eq('id', id);

      if (error) {
        throw error;
      }

      console.log('✅ Article rejected successfully');
      toast.success('Article rejected', {
        description: 'The article has been moved to rejected status'
      });
      
      // Trigger refetch
      if (onOpen) {
        onOpen(id);
      }
    } catch (error: any) {
      console.error('❌ Error rejecting article:', error);
      toast.error('Failed to reject article', {
        description: error.message || 'An unexpected error occurred'
      });
    } finally {
      setIsRejecting(false);
    }
  };

  return (
    <Card className="relative overflow-hidden bg-[#3b1660] border-[#8a48ff]/30 text-white shadow-xl">
      {/* Top media */}
      <div className="relative h-48 w-full overflow-hidden">
        {youtube_thumbnail_url ? (
          <>
            <img
              src={youtube_thumbnail_url}
              alt={video_title ?? "Original video thumbnail"}
              className="h-full w-full object-cover"
              loading="lazy"
            />
            {/* Black overlay gradient */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
          </>
        ) : (
          <div className="h-full w-full bg-black/20 flex items-center justify-center">
            <Play className="w-8 h-8 opacity-70" />
          </div>
        )}

        {/* Status badge */}
        <div className="absolute top-3 right-3">
          <Badge className={cn("rounded-full px-3 py-1 text-xs", statusColor[status])}>
            {status}
          </Badge>
        </div>
      </div>

      <CardHeader className="pb-2">
        <CardTitle className="text-base leading-tight">
          {suggested_title || "Generated Article Title"}
        </CardTitle>
        <div className="mt-2 flex items-center gap-3 text-xs text-white/70">
          {channel_name && <span className="truncate max-w-[60%]">{channel_name}</span>}
          {created_at && (
            <>
              <span className="opacity-40">•</span>
              <time dateTime={created_at}>{new Date(created_at).toLocaleDateString()}</time>
            </>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Original Video */}
        <section>
          <h4 className="text-sm font-semibold mb-2 opacity-90">Original Video</h4>
          <div className="rounded-lg bg-white/5 p-3 text-sm">
            <p className="line-clamp-2">{video_title}</p>
            {video_url && (
              <a
                href={video_url}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-xs text-blue-300 hover:text-blue-200"
              >
                Watch on YouTube <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </section>

        {/* Summary */}
        <section>
          <h4 className="text-sm font-semibold mb-2 opacity-90">Summary</h4>
          <p className="rounded-lg bg-white/5 p-3 text-sm leading-relaxed max-h-28 overflow-auto">
            {summary || "—"}
          </p>
        </section>

        {/* Strategic Fit */}
        <section className="grid grid-cols-2 gap-3">
          <div>
            <h4 className="text-sm font-semibold mb-2 opacity-90">Strategic Fit</h4>
            <div className="rounded-lg bg-white/5 px-2 py-1 text-xs inline-block">
              {strategic_fit || "—"}
            </div>
          </div>

          {/* Strategic Value */}
          <div>
            <h4 className="text-sm font-semibold mb-2 opacity-90">Strategic Value</h4>
            <p className="rounded-lg bg-white/5 p-2 text-xs max-h-16 overflow-auto">
              {strategic_value || "—"}
            </p>
          </div>
        </section>

        {/* Action Buttons */}
        <div className="pt-2 flex gap-2">
          {/* Generate Full Article Button */}
          <Button
            variant="secondary"
            className="flex-1 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30"
            onClick={handleGenerateFullArticle}
            disabled={isGenerating || isRejecting || CleanApprovalService.isProcessing(id) || status === 'rejected'}
          >
            {isGenerating || CleanApprovalService.isProcessing(id) ? (
              <>
                <div className="w-4 h-4 mr-2 border-2 border-emerald-200 border-t-transparent rounded-full animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Check className="w-4 h-4 mr-2" />
                Generate Full Article
              </>
            )}
          </Button>

          {/* Reject Button */}
          <Button
            variant="secondary"
            size="icon"
            className="bg-red-500/20 text-red-200 hover:bg-red-500/30 border-red-500/30"
            onClick={handleRejectArticle}
            disabled={isGenerating || isRejecting || status === 'rejected'}
            title="Reject Article"
          >
            {isRejecting ? (
              <div className="w-4 h-4 border-2 border-red-200 border-t-transparent rounded-full animate-spin" />
            ) : (
              <X className="w-4 h-4" />
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}