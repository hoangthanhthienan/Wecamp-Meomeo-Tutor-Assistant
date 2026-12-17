import { useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { AuthContext, type Profile } from "./auth-context";
import { authClient, supabase, oauthCallbackError } from "../lib/supabase";
import { ApiError, apiRequest } from "../services/api";
import { accountView } from "./profile-state";
import { shouldOfferOnboarding } from "./oauth";
import { isRecoverySession, rememberRecovery } from "./recovery-session";
export function AuthProvider({ children }: { children: ReactNode }) {
  const [registrationRequested, setRegistrationRequested] = useState(() =>
    window.location.pathname === "/auth/callback" && new URLSearchParams(window.location.search).get("intent") === "signup");
  const [recovering, setRecovering] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [initialized, setInitialized] = useState(!supabase);
  const [callbackFailure, setCallbackFailure] = useState(oauthCallbackError);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [resolvedToken, setResolvedToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const userId = session?.user.id;
  const accessToken = session?.access_token;
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void supabase.auth.initialize().then(async ({ error }) => {
      if (!active) return;
      if (error && !oauthCallbackError) setCallbackFailure("Unable to restore your sign-in. Please start again.");
      const restored = await supabase!.auth.getSession();
      if (!active) return;
      if (restored.error && !oauthCallbackError) setCallbackFailure("Unable to restore your sign-in. Please start again.");
      setSession(restored.data.session);
      setRecovering(isRecoverySession(restored.data.session));
      setInitialized(true);
    }).catch(() => { if (active) { setCallbackFailure("Unable to restore your sign-in. Please start again."); setInitialized(true); } });
    const { data } = supabase.auth.onAuthStateChange((event, current) => {
      if (event === "PASSWORD_RECOVERY") {
        rememberRecovery(current);
        setRecovering(true);
      } else if (!current) {
        rememberRecovery(null);
        setRecovering(false);
      } else if (event === "INITIAL_SESSION" || event === "SIGNED_IN") {
        // SIGNED_IN can also fire when a tab regains focus with the same session.
        const recovery = isRecoverySession(current);
        setRecovering(recovery);
        if (!recovery) rememberRecovery(null);
      }
      setSession(current);
      if (!current) setProfile(null);
    });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setError(""); setNeedsOnboarding(false); setLoading(true);
      if (!supabase) { setError("Authentication is not configured."); setLoading(false); return; }
      if (!userId || !accessToken) { setProfile(null); setLoading(false); return; }
      apiRequest<{ profile: Profile }>("/api/me", { headers: { Authorization: `Bearer ${accessToken}` } })
        .then(({ profile }) => { if (active) setProfile(profile); })
        .catch((error: unknown) => { if (active) {
          // Explicit access denial invalidates the profile. Temporary network/server
          // failures during refresh can retain the existing workspace.
          if (error instanceof ApiError && [401, 403, 404, 422].includes(error.status)) setProfile(null);
          setNeedsOnboarding(error instanceof ApiError && shouldOfferOnboarding(error.status, registrationRequested));
          setError(error instanceof Error ? error.message : "Unable to load profile.");
        } })
        .finally(() => { if (active) { setResolvedToken(accessToken); setLoading(false); } });
    }, 0);
    return () => { active = false; clearTimeout(timer); };
  }, [userId, accessToken, attempt, registrationRequested]);
  const view = accountView({ userId, profile, initialized,
    pending: loading || Boolean(accessToken && resolvedToken !== accessToken), error, needsOnboarding });
  async function signOut(scope: "local" | "global" = "global") {
    const { error } = await authClient().auth.signOut({ scope });
    if (error) throw error;
    rememberRecovery(null);
    setRegistrationRequested(false); setRecovering(false); setProfile(null); setSession(null);
  }
  return <AuthContext.Provider value={{ session, ...view, initialized, recovering, callbackFailure, retry: () => setAttempt((n) => n + 1), beginRegistration: () => setRegistrationRequested(true), signOut }}>{children}</AuthContext.Provider>;
}
