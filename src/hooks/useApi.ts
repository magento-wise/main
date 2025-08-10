import { useRef } from "react";
import { apiClient, RequestOptions } from "@/lib/apiClient";

type CacheKey = string;

export function useApi() {
  const inflight = useRef<Map<CacheKey, Promise<any>>>(new Map());

  async function request(opts: RequestOptions) {
    const key = JSON.stringify({ m: opts.method ?? "GET", u: opts.url, p: opts.params, d: opts.data });
    if (inflight.current.has(key)) {
      return inflight.current.get(key)!;
    }
    const p = apiClient.request(opts).finally(() => {
      inflight.current.delete(key);
    });
    inflight.current.set(key, p);
    return p;
  }

  return {
    request,
    get: (url: string, params?: RequestOptions["params"]) => request({ url, params, method: "GET" }),
    post: (url: string, data?: any) => request({ url, data, method: "POST" }),
    put: (url: string, data?: any) => request({ url, data, method: "PUT" }),
    patch: (url: string, data?: any) => request({ url, data, method: "PATCH" }),
    delete: (url: string) => request({ url, method: "DELETE" }),
  };
}


