import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/auth-context";
import { hasPasswordIdentity, passwordConfirmation, changeAccountPassword } from "../../auth/password-actions";
import { PASSWORD_REQUIREMENTS } from "../../auth/validation";
import { authClient } from "../../lib/supabase";
import { Card } from "../ui/card";
import { PasswordField } from "../ui/password-field";
import { Button } from "../ui/button";
import { Banner } from "../ui/banner";
export function ChangePassword() {
  const { session, signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [updated, setUpdated] = useState(false);
  const [password, setPassword] = useState("");
  const navigate = useNavigate();
  async function finish() { await signOut("local"); navigate("/sign-in?password=updated", { replace: true }); }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !session?.user.email) return;
    const data = new FormData(event.currentTarget);
    const password = String(data.get("password"));
    const current = String(data.get("current"));
    const validation = passwordConfirmation(password, String(data.get("confirmation")));
    if (validation) { setError(validation); return; }
    if (current === password) { setError("Choose a different password from your current password."); return; }
    setBusy(true); setError("");
    try {
      const client = authClient();
      await changeAccountPassword(client.auth, session.user, current, password, String(data.get("confirmation")));
      setUpdated(true);
      await finish();
    } catch (error) { setError(error instanceof Error ? error.message : "Unable to change password."); }
    finally { setBusy(false); }
  }
  return <Card as="section" padding="lg" style={{ maxWidth: 560, display: "grid", gap: "var(--space-4)" }}>
    <h2 className="heading">Password and security</h2>
    {error && <Banner tone="danger">{error}</Banner>}
    {updated ? <><Banner tone="success">Password updated. Finish signing out to continue.</Banner><Button loading={busy} onClick={() => { setBusy(true); void finish().catch(() => setError("Unable to sign out. Please retry.")).finally(() => setBusy(false)); }}>Finish signing out</Button></>
      : !hasPasswordIdentity(session?.user.identities) ? <Banner tone="info">You sign in with Google. Manage your password in your Google Account; no MeoDesk password is needed.</Banner>
      : <form onSubmit={submit} style={{ display: "grid", gap: "var(--space-4)" }} aria-busy={busy}>
        <p>Confirm your current password to choose a new one. You will sign in again after saving.</p>
        <PasswordField name="current" label="Current password" autoComplete="current-password" required />
        <PasswordField name="password" label="New password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" minLength={8} required hint={PASSWORD_REQUIREMENTS} />
        <PasswordField name="confirmation" label="Confirm new password" matchValue={password} autoComplete="new-password" required />
        <Button type="submit" loading={busy}>Change password</Button>
      </form>}
  </Card>;
}
