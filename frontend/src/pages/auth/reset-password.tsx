import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/auth-context";
import { passwordConfirmation, recoveryToken, resetRecoveredPassword, RecoverySessionError } from "../../auth/password-actions";
import { PASSWORD_REQUIREMENTS } from "../../auth/validation";
import { rememberRecovery } from "../../auth/recovery-session";
import { authClient } from "../../lib/supabase";
import { PasswordField } from "../../components/ui/password-field";
import { Button } from "../../components/ui/button";
import { Banner } from "../../components/ui/banner";
import { LogoLoader } from "../../components/common/logo-loader";
import "./oauth.css";

export function ResetPasswordPage() {
  const { session, recovering, initialized, signOut, callbackFailure } = useAuth();
  const [token, setToken] = useState(() => recoveryToken(window.location.href));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [updated, setUpdated] = useState(false);
  const [password, setPassword] = useState("");
  const navigate = useNavigate();
  if (!initialized) return <LogoLoader message="Checking your recovery link..." />;
  async function verify() {
    if (!token || busy) return;
    setBusy(true); setError("");
    try {
      const { error } = await authClient().auth.verifyOtp({ type: "recovery", token_hash: token });
      if (error) { setInvalid(true); throw new Error("This recovery link is expired, invalid, or already used. Request a new link."); }
      window.history.replaceState(null, "", "/reset-password");
      setToken(null);
    } catch (error) { setError(error instanceof Error ? error.message : "Unable to verify this link."); }
    finally { setBusy(false); }
  }
  async function finish() {
    await signOut("local");
    navigate("/sign-in?password=updated", { replace: true });
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !recovering || !session || invalid) return;
    const data = new FormData(event.currentTarget);
    const password = String(data.get("password"));
    const validation = passwordConfirmation(password, String(data.get("confirmation")));
    if (validation) { setError(validation); return; }
    setBusy(true); setError("");
    try {
      const client = authClient();
      await resetRecoveredPassword(client.auth, session.user.id, recovering, password, String(data.get("confirmation")));
      rememberRecovery(null);
      setUpdated(true);
      await finish();
    } catch (error) {
      if (error instanceof RecoverySessionError) setInvalid(true);
      setError(error instanceof Error ? error.message : "Unable to reset your password.");
    }
    finally { setBusy(false); }
  }
  return <section className="oauth-panel">
    <div className="oauth-heading"><h1>Reset your password</h1><p>Choose a strong password to get back to your lessons.</p></div>
    {error && <Banner tone="danger">{error}</Banner>}
    {updated ? <><Banner tone="success">Your password was updated. Finish signing out before signing in again.</Banner><Button loading={busy} onClick={() => { setBusy(true); void finish().catch(() => setError("Unable to finish signing out. Please retry.")).finally(() => setBusy(false)); }}>Finish and sign out</Button></>
      : token && !invalid ? <><p>Continue to verify your recovery link. Links can only be used once.</p><Button loading={busy} onClick={() => { void verify(); }}>Continue securely</Button></>
      : recovering && session && !invalid && !callbackFailure ? <form className="oauth-panel" onSubmit={submit} aria-busy={busy}>
        <PasswordField name="password" label="New password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" required minLength={8} hint={PASSWORD_REQUIREMENTS} />
        <PasswordField name="confirmation" label="Confirm new password" matchValue={password} autoComplete="new-password" required />
        <Button type="submit" loading={busy}>Save password</Button>
      </form> : <Banner tone="danger">This recovery link is expired, invalid, or already used. Request a new link to continue.</Banner>}
    {!updated && <Link to="/forgot-password">Request a new recovery link</Link>}
    {recovering && session ? <Button variant="ghost" disabled={busy} onClick={() => {
      setBusy(true);
      void signOut("local").then(() => navigate("/sign-in", { replace: true }))
        .catch(() => setError("Unable to sign out. Please retry."))
        .finally(() => setBusy(false));
    }}>Cancel and sign out</Button> : <Link to="/sign-in">Back to sign in</Link>}
  </section>;
}
