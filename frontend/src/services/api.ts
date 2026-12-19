export class ApiError extends Error {
  status: number;
  /** The API's error code, e.g. "VALIDATION_ERROR", when the server sent one. */
  code?: string;
  /** Per-field messages, keyed by the request's field names, when the server sent them. */
  fields?: Record<string, string>;
  constructor(status: number, message: string, details: { code?: string; fields?: Record<string, string> } = {}) {
    super(message);
    this.status = status;
    this.code = details.code;
    this.fields = details.fields;
  }
}
export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const origin = import.meta.env.VITE_SERVER_ORIGIN ?? "";
  const response = await fetch(`${origin}${path}`, init);
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const errPayload = body?.error;
    const errMsg = typeof errPayload === "string" ? errPayload : errPayload?.message ?? `Request failed (${response.status}).`;
    throw new ApiError(response.status, errMsg);
  }
  return await response.json() as T;
}
