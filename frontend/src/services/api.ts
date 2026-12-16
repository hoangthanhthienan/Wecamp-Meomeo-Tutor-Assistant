export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}
export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const origin = import.meta.env.VITE_SERVER_ORIGIN ?? "";
  const response = await fetch(`${origin}${path}`, init);
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(response.status, body?.error ?? `Request failed (${response.status}).`);
  }
  return await response.json() as T;
}
