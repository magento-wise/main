import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ChannelsService } from "@/services/ChannelsService";
import { Button } from "@/components/ui/button";
import { AlertCircle, Loader2, PlaySquare } from "lucide-react";
import { toast } from "sonner";

export default function NewVideosBanner() {
  const qc = useQueryClient();

  const { data: count = 0, isLoading, isError } = useQuery({
    queryKey: ["channels", "new-videos-count"],
    queryFn: ChannelsService.getNewVideosCount,
    refetchOnWindowFocus: false,
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  const { mutate: processAll, isPending } = useMutation({
    mutationFn: ChannelsService.processAllVideos,
    onSuccess: (res) => {
      toast.success("Processing started", {
        description: `Queued ${res.queued} video(s) for processing.`,
      });
      qc.invalidateQueries({ queryKey: ["channels", "new-videos-count"] });
    },
    onError: (err: any) => {
      toast.error("Failed to start processing", {
        description: String(err?.message ?? err),
      });
    },
  });

  if (isLoading || isError || count === 0) return null;

  return (
    <div className="rounded-2xl bg-gradient-to-r from-purple-700 to-violet-600 p-5 text-white shadow-lg">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <div className="text-lg font-semibold">{count} new videos detected across all channels</div>
          <p className="text-white/90">
            These videos will be automatically processed and available for review in the <b>New Suggestions</b> tab.
          </p>
          <div className="flex items-center gap-2 text-sm text-white/90">
            <AlertCircle className="h-4 w-4" />
            <span>Automatic processing — No manual review needed</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-white/90">
            <PlaySquare className="h-4 w-4" />
            <span>Review generated articles in <b>New Suggestions</b></span>
          </div>
        </div>

        <div className="flex-shrink-0">
          <Button
            size="lg"
            className="bg-emerald-500 hover:bg-emerald-500/90 text-white"
            disabled={isPending}
            onClick={() => processAll()}
          >
            {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Process all videos
          </Button>
        </div>
      </div>
    </div>
  );
}
