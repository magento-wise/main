import { apiClient } from "@/lib/apiClient";

export const YouTubeService = {
  scanChannel: (channelId: string) => apiClient.post(`/api/youtube/scan`, { channelId }),
  listVideos: (channelId: string) => apiClient.get(`/api/youtube/${channelId}/videos`),
  refreshQuota: () => apiClient.post(`/api/youtube/refresh-quota`),
};


