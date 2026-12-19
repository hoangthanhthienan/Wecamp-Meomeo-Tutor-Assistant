import { ApiError } from "./api";
import { authClient } from "../lib/supabase";

/** Calls the backend as the signed-in user. Handles empty (204) responses. */
export async function authedRequest<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const { data } = await authClient().auth.getSession();
  const origin = import.meta.env.VITE_SERVER_ORIGIN ?? "";
  const response = await fetch(`${origin}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${data.session?.access_token}`,
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const error = body?.error;
    const message = typeof error === "string" ? error : error?.message ?? `Request failed (${response.status}).`;
    throw new ApiError(response.status, message, {
      code: typeof error?.code === "string" ? error.code : undefined,
      fields: error && typeof error.fields === "object" ? error.fields : undefined,
    });
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
