import { supabase } from "@/integrations/supabase/client";

export const ChannelsService = {
  async getNewVideosCount(): Promise<number> {
    const { data, error } = await supabase.rpc("count_new_videos_for_user");
    if (error) {
      console.error('Error getting new videos count:', error);
      throw error;
    }
    return (data as number) ?? 0;
  },

  async processAllVideos(): Promise<{ queued: number; errors?: string[]; message?: string }> {
    const { data, error } = await supabase.functions.invoke("process-all-videos", {
      method: "POST",
      body: {},
    });
    if (error) {
      console.error('Error processing all videos:', error);
      throw error;
    }
    return (data ?? { queued: 0 }) as { queued: number; errors?: string[]; message?: string };
  },
};
