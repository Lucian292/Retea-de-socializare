import { appConfig } from "@/lib/config";
import { useAuthStore } from "@/store/auth-store";
import type { ApiErrorResponse } from "@/types/common";

interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  authenticated?: boolean;
}

const buildHeaders = (options: ApiRequestOptions): Headers => {
  const headers = new Headers(options.headers);

  if (options.body != null && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (options.authenticated !== false) {
    const token = useAuthStore.getState().accessToken;
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }

  return headers;
};

const parseError = async (response: Response): Promise<string> => {
  try {
    const payload = (await response.json()) as ApiErrorResponse;
    if (Array.isArray(payload.errors) && payload.errors.length > 0) {
      return payload.errors.join("\n");
    }
  } catch {
    // Fall through to status text.
  }

  return response.statusText || "Unexpected API error";
};

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const headers = buildHeaders(options);
  const endpoint = `${appConfig.apiUrl}${path}`;

  const response = await fetch(endpoint, {
    ...options,
    headers,
    body:
      options.body == null
        ? undefined
        : options.body instanceof FormData
          ? options.body
          : JSON.stringify(options.body),
    cache: "no-store",
  });

  if (response.status === 204) {
    return undefined as T;
  }

  if (!response.ok) {
    if (response.status === 401) {
      useAuthStore.getState().clearSession();
    }
    throw new Error(await parseError(response));
  }

  const bodyText = await response.text();
  if (!bodyText.trim()) return undefined as T;
  return JSON.parse(bodyText) as T;
}
