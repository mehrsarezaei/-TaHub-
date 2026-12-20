// JSON transport for the draft TAHub API v1 contract.
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly field: string | null = null,
    public readonly retryAfterSeconds: number | null = null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type ApiOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
  csrfToken?: string;
  sameOrigin?: boolean;
};

function endpointUrl(path: string, sameOrigin = false): URL {
  const configured = sameOrigin ? window.location.origin + "/api/v1/" : process.env.NEXT_PUBLIC_API_URL;
  if (!configured) {
    throw new ApiError(0, "API_NOT_CONFIGURED", "API base URL is missing.");
  }
  const base = new URL(configured.replace(/\/+$/, "") + "/");
  if (!["http:", "https:"].includes(base.protocol) || base.username || base.password || base.search || base.hash) {
    throw new ApiError(0, "API_NOT_CONFIGURED", "Invalid API base URL.");
  }
  const url = new URL(path.replace(/^\/+/, ""), base);
  if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) {
    throw new ApiError(0, "INVALID_API_PATH", "Endpoint must be inside the API base.");
  }
  return url;
}

export async function apiRequest<T>(
  path: string,
  options: ApiOptions = {},
): Promise<T | undefined> {
  const url = endpointUrl(path, options.sameOrigin);
  const headers = new Headers({ Accept: "application/json" });
  if (options.body !== undefined) headers.set("Content-Type", "application/json");
  if (options.csrfToken) headers.set("X-CSRFToken", options.csrfToken);

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      credentials: "include",
      cache: "no-store",
      redirect: "error",
      signal: options.signal,
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new ApiError(0, "NETWORK_ERROR", "Could not reach the API.");
  }

  if (response.status === 204) return undefined;
  const payload: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const data = payload && typeof payload === "object"
      ? payload as Record<string, unknown> : {};
    const retryAfter = response.headers.get("Retry-After");
    const seconds = retryAfter && /^\d+$/.test(retryAfter.trim()) ? Number(retryAfter) : NaN;
    throw new ApiError(
      response.status,
      typeof data.code === "string" ? data.code : "HTTP_" + response.status,
      typeof data.message === "string" ? data.message : "API request failed.",
      typeof data.field === "string" ? data.field : null,
      Number.isSafeInteger(seconds) && seconds <= 2147483 ? seconds : null,
    );
  }
  if (payload === undefined) {
    throw new ApiError(response.status, "INVALID_RESPONSE", "Expected a JSON response.");
  }
  return payload as T;
}
