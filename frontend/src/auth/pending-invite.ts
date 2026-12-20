const KEY = "meodesk.pendingInvite";

/** Remembers the invitation a signed-out student opened, so sign-in can bring them back to it. */
export function rememberInvite(path: string) {
  sessionStorage.setItem(KEY, path);
}

export function pendingInvite(): string | null {
  const path = sessionStorage.getItem(KEY);
  return path && /^\/invite\/[\w-]+$/.test(path) ? path : null;
}

export function forgetInvite() {
  sessionStorage.removeItem(KEY);
}
