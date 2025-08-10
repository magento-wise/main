import { apiClient } from "@/lib/apiClient";

export const ArticlesService = {
  list: (params: { stage?: string; page?: number; pageSize?: number }) =>
    apiClient.get("/api/articles", params),
  getById: (id: string) =>
    apiClient.get(`/api/articles/${id}`),
  approve: (id: string) =>
    apiClient.post(`/api/articles/${id}/approve`),
  publish: (id: string) =>
    apiClient.post(`/api/articles/${id}/publish`),
};


