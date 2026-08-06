import { getPublicEnv } from "@/lib/env";
import type { ApiErrorBody } from "@/types/api";
import {
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
  setAuthTokens,
} from "@/services/api/auth-tokens";

export class ApiError extends Error {
  readonly code: string;
  readonly requestId: string;
  readonly status: number;
  readonly details?: Record<string, unknown>;

  constructor(
    message: string,
    options: {
      code: string;
      requestId: string;
      status: number;
      details?: Record<string, unknown>;
    },
  ) {
    super(message);
    this.name = "ApiError";
    this.code = options.code;
    this.requestId = options.requestId;
    this.status = options.status;
    this.details = options.details;
  }
}

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
};

/**
 * Shared HTTP client. Features must call through here, no ad-hoc fetch.
 * Uses same-origin proxy when API base is empty, plus Bearer token backup
 * (cross-port cookies between :3000 and :3001 are unreliable).
 */
export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { NEXT_PUBLIC_API_BASE_URL } = getPublicEnv();
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");

  const access = getAccessToken();
  if (access && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${access}`);
  }

  let body = options.body;
  if (
    path === "/v1/auth/refresh" &&
    body &&
    typeof body === "object" &&
    !Array.isArray(body)
  ) {
    const refresh = getRefreshToken();
    if (refresh && !("refreshToken" in (body as object))) {
      body = { ...(body as object), refreshToken: refresh };
    }
  }

  if (body !== undefined && !(body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${NEXT_PUBLIC_API_BASE_URL}${path}`, {
    ...options,
    credentials: "include",
    headers,
    body:
      body === undefined
        ? undefined
        : body instanceof FormData
          ? body
          : JSON.stringify(body),
  });

  if (!response.ok) {
    let payload: ApiErrorBody | null = null;
    try {
      payload = (await response.json()) as ApiErrorBody;
    } catch {
      payload = null;
    }

    if (response.status === 401 && path !== "/v1/auth/refresh") {
      // leave tokens; AuthGate / callers may refresh
    }

    throw new ApiError(
      payload?.error.message ?? "Something went wrong on our side.",
      {
        code: payload?.error.code ?? "HTTP_ERROR",
        requestId: payload?.error.request_id ?? "unknown",
        status: response.status,
        details: payload?.error.details,
      },
    );
  }

  if (response.status === 204) {
    if (path === "/v1/auth/logout") clearAuthTokens();
    return undefined as T;
  }

  const data = (await response.json()) as T;
  if (
    data &&
    typeof data === "object" &&
    "accessToken" in data &&
    typeof (data as { accessToken?: unknown }).accessToken === "string"
  ) {
    const session = data as {
      accessToken: string;
      refreshToken?: string;
    };
    setAuthTokens({
      accessToken: session.accessToken,
      refreshToken: session.refreshToken ?? null,
    });
  }

  return data;
}
