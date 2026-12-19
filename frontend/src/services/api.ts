export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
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
