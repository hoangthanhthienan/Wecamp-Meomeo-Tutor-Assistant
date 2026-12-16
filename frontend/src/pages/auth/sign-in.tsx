import { googleOAuthOptions } from "../../auth/oauth";
import { validateRegistration } from "../../auth/validation";
import { useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";
import { Button } from "../../components/ui/button";
import { TextField } from "../../components/ui/text-field";
import { Select } from "../../components/ui/select";
import { authClient } from "../../lib/supabase";
import { homeFor, useAuth } from "../../auth/auth-context";

export function SignInPage({ register = false }: { register?: boolean }) {
  const { profile, loading, needsOnboarding, error: profileError, retry, signOut, session } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  if (profile && !loading) return <Navigate to={homeFor(profile.role)} replace />;
  if (session && needsOnboarding && !loading) return <Navigate to="/onboarding" replace />;
  async function google() {
    setBusy(true); setError("");
    try {
      const { error } = await authClient().auth.signInWithOAuth(googleOAuthOptions(window.location.origin));
      if (error) throw error;
    } catch (error) { setError(error instanceof Error ? error.message : "Unable to start Google sign-in."); setBusy(false); }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage("");
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email")).trim();
    const password = String(data.get("password"));
    const fullName = String(data.get("fullName") ?? "").trim();
    const validation = register ? validateRegistration(fullName, password, String(data.get("confirmation"))) : "";
    if (validation) { setError(validation); return; }
    setBusy(true);
    try {
      const client = authClient();
      if (register) {
        const { error } = await client.auth.signUp({ email, password, options: {
          data: { full_name: fullName, account_type: data.get("accountType") },
          emailRedirectTo: `${window.location.origin}/sign-in`,
        } });
        if (error) throw error;
        setMessage("Check your email for a verification link, then sign in. If you already have an account, sign in instead.");
      } else {
        const { error } = await client.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (error) { setError(error instanceof Error ? error.message : "Unable to authenticate. Try again."); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit} style={{ display: "grid", gap: "var(--space-4)" }} aria-busy={busy || loading}>
    <h1 className="heading">{register ? "Create account" : "Sign in"}</h1>
    <Button variant="secondary" loading={busy} disabled={loading} onClick={() => { void google(); }}>Continue with Google</Button>
    {register && <><TextField name="fullName" label="Full name" autoComplete="name" required maxLength={100} />
      <Select name="accountType" label="Account type" required options={[{ value: "TUTOR", label: "Tutor" }, { value: "STUDENT", label: "Student" }]} /></>}
    <TextField name="email" label="Email" type="email" autoComplete="email" required maxLength={254} />
    <TextField name="password" label="Password" type="password" autoComplete={register ? "new-password" : "current-password"} required minLength={register ? 8 : undefined} hint={register ? "At least 8 characters." : undefined} />
    {register && <TextField name="confirmation" label="Confirm password" type="password" autoComplete="new-password" required />}
    {(error || profileError) && <p role="alert">{error || profileError}</p>}
    {message && <p role="status">{message}</p>}
    <Button type="submit" loading={busy} disabled={loading}>{register ? "Create account" : "Sign in"}</Button>
    {session && profileError && <><Button onClick={retry}>Retry profile</Button><Button onClick={() => { void signOut().catch((e: Error) => setError(e.message)); }}>Sign out</Button></>}
    <Link to={register ? "/sign-in" : "/register"}>{register ? "Already have an account? Sign in" : "Create an account"}</Link>
  </form>;
}
