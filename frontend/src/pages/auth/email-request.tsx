import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { validateEmail } from "../../auth/validation";
import { authClient } from "../../lib/supabase";
import { EMAIL_CONFIRMATION, EMAIL_COOLDOWN_MS } from "../../auth/password-actions";
import { TextField } from "../../components/ui/text-field";
import { Button } from "../../components/ui/button";
import { Banner } from "../../components/ui/banner";
import "./oauth.css";

export function EmailRequestPage({ verification = false }: { verification?: boolean }) {
  const { state } = useLocation();
  const sent = verification && state?.sent === true;
  const key = verification ? "meodesk:verification-cooldown" : "meodesk:recovery-cooldown";
  const [until, setUntil] = useState(() => { try { return Number(localStorage.getItem(key)) || 0; } catch { return 0; } });
  const [now, setNow] = useState(Date.now);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [emailError, setEmailError] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.ceil((until - now) / 1000));
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || Date.now() < until) return;
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    const validation = validateEmail(email);
    setEmailError(validation);
    if (validation) return;
    setBusy(true); setError(""); setMessage("");
    const deadline = Date.now() + EMAIL_COOLDOWN_MS;
    setUntil(deadline); setNow(Date.now());
    try { localStorage.setItem(key, String(deadline)); } catch { /* In-memory cooldown still applies. */ }
    try {
      const client = authClient();
      const result = verification
        ? await client.auth.resend({ type: "signup", email, options: { emailRedirectTo: `${window.location.origin}/email-verified` } })
        : await client.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
      // Account-specific errors and rate limits must not reveal whether an email exists.
      if (result.error && (result.error.status === undefined || result.error.status >= 500)) {
        setError("Email could not be requested right now. Please try again later.");
      } else setMessage(EMAIL_CONFIRMATION);
    } catch { setError("Email could not be requested right now. Please try again later."); }
    finally { setBusy(false); }
  }
  return <form noValidate className="oauth-panel" onSubmit={submit} aria-busy={busy}>
    <div className="oauth-heading">
      <h1>{verification ? "Verify your email" : "Forgot your password?"}</h1>
      <p>{verification ? sent ? "Your verification email has been requested." : "Request a fresh confirmation link to finish creating your account." : "Enter your email and we will help you get back to your workspace."}</p></div>
    {sent && <Banner tone="success" title="Check your inbox">A verification email has been requested for <strong>{state?.email}</strong>. If this address is eligible, the link will arrive shortly. Check your spam folder too.</Banner>}
    <TextField name="email" label="Email" type="email" autoComplete="email" maxLength={254} required error={emailError} onBlur={(event) => setEmailError(validateEmail(event.currentTarget.value))} onChange={() => { setEmailError(""); setError(""); setMessage(""); }} defaultValue={verification ? state?.email ?? "" : ""} />
    {message && <Banner tone="success">{message}</Banner>}
    {error && <Banner tone="danger">{error}</Banner>}
    <Button type="submit" variant={verification ? "secondary" : "primary"} loading={busy} disabled={seconds > 0}>{seconds ? `Try again in ${seconds}s` : verification ? "Resend verification email" : "Send reset link"}</Button>
    <p className="oauth-footnote">Email requests are limited. Please wait before trying again.</p>
    {verification && <p>Already registered? <Link to="/sign-in">Sign in</Link> or <Link to="/forgot-password">reset your password</Link>. Registering again may not send another verification email.</p>}
    <Link className="oauth-return" to="/sign-in">Back to sign in</Link>
  </form>;
}
