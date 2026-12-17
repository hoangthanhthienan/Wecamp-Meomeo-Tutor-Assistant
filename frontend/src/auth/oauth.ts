// Keep callback parsing independent of session storage; Supabase owns the session.
export function callbackError(url: string): string {
  const parsed = new URL(url);
  const query = parsed.searchParams;
  const hash = new URLSearchParams(parsed.hash.slice(1));
  const error = query.get("error") ?? hash.get("error");
  if (!error && !query.has("error_description") && !hash.has("error_description")) return "";
  return error === "access_denied"
    ? "Google authorization was cancelled or denied. Please try again."
    : "Google sign-in failed. Please start again from the sign-in page.";
}
export function googleOAuthOptions(origin: string, register = false) {
  return { provider: "google" as const, options: {
    scopes: "openid email profile",
    redirectTo: `${origin}/auth/callback?intent=${register ? "signup" : "signin"}`,
    queryParams: { prompt: "select_account" },
  } };
}
export function validateOnboarding(fullName: string, role: string): string {
  if (!fullName.trim() || fullName.trim().length > 100) return "Enter a full name of at most 100 characters.";
  if (role !== "TUTOR" && role !== "STUDENT") return "Choose Tutor or Student.";
  return "";
}

export function shouldOfferOnboarding(status: number, registrationRequested: boolean): boolean {
  return status === 422 || (status === 404 && registrationRequested);
}

// An authenticated identity still needs an application profile before entering a workspace.
export function oauthDestination(state: {
  loading: boolean; failed: boolean; hasSession: boolean; hasProfile: boolean; needsOnboarding: boolean;
}): "loading" | "error" | "onboarding" | "workspace" {
  if (state.loading) return "loading";
  if (state.failed || !state.hasSession) return "error";
  if (state.needsOnboarding) return "onboarding";
  return state.hasProfile ? "workspace" : "error";
}
