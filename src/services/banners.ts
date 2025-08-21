import { apiClient } from "@/lib/apiClient";

export const BannersService = {
  generateForArticle: (articleId: string) => apiClient.post(`/api/banners/generate`, { articleId }),
  getForArticle: (articleId: string) => apiClient.get(`/api/banners/${articleId}`),
};


