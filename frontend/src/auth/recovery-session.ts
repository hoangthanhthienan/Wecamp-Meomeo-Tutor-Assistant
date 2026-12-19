const KEY = "meodesk:recovery-user";
type RecoverySession = { user: { id: string }; access_token: string };

function sessionKey(session: RecoverySession) {
  try {
    const payload = JSON.parse(atob(session.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.session_id === "string" ? `${session.user.id}:${payload.session_id}` : null;
  } catch { return null; }
}

// This only restores the recovery UI; Supabase still validates the session and user.
export function rememberRecovery(session: RecoverySession | null) {
  try {
    const key = session && sessionKey(session);
    if (key) sessionStorage.setItem(KEY, key);
    else sessionStorage.removeItem(KEY);
  } catch { /* Recovery still works in memory when storage is unavailable. */ }
}

export function isRecoverySession(session: RecoverySession | null): boolean {
  try { return Boolean(session && sessionKey(session) && sessionStorage.getItem(KEY) === sessionKey(session)); }
  catch { return false; }
}
