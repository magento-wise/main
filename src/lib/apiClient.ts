export type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  url: string;
  data?: any;
  params?: Record<string, string | number | boolean | null | undefined>;
  headers?: Record<string, string>;
  signal?: AbortSignal;
};

export class ApiError extends Error {
  status?: number;
  info?: any;
  constructor(message: string, status?: number, info?: any) {
    super(message);
    this.status = status;
    this.info = info;
  }
}

function buildQuery(params?: RequestOptions["params"]) {
  if (!params) return "";
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null) sp.set(k, String(v));
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

async function doFetch(opts: RequestOptions) {
  const { method = "GET", url, data, headers = {}, signal } = opts;
  const res = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: method === "GET" ? undefined : JSON.stringify(data ?? {}),
    signal,
  });
  let json: any = null;
  const txt = await res.text();
  try { json = txt ? JSON.parse(txt) : null; } catch { json = { raw: txt }; }
  if (!res.ok) {
    throw new ApiError(`Request failed: ${res.status}`, res.status, json);
  }
  return json;
}

export const apiClient = {
  request: async (opts: RequestOptions) => {
    const urlWithParams = opts.url + buildQuery(opts.params);
    return doFetch({ ...opts, url: urlWithParams });
  },
  get: (url: string, params?: RequestOptions["params"], headers?: RequestOptions["headers"]) =>
    doFetch({ url: url + buildQuery(params), method: "GET", headers }),
  post: (url: string, data?: any, headers?: RequestOptions["headers"]) =>
    doFetch({ url, method: "POST", data, headers }),
  put: (url: string, data?: any, headers?: RequestOptions["headers"]) =>
    doFetch({ url, method: "PUT", data, headers }),
  patch: (url: string, data?: any, headers?: RequestOptions["headers"]) =>
    doFetch({ url, method: "PATCH", data, headers }),
  delete: (url: string, headers?: RequestOptions["headers"]) =>
    doFetch({ url, method: "DELETE", headers }),
};


