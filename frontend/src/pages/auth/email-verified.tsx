import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/auth-context";
import { Button } from "../../components/ui/button";
import { Banner } from "../../components/ui/banner";
import { LogoLoader } from "../../components/common/logo-loader";
import "./oauth.css";

export function EmailVerifiedPage() {
  const { initialized, session, callbackFailure, signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  if (!initialized) return <LogoLoader message="Verifying your email..." />;
  if (callbackFailure || !session?.user.email_confirmed_at) return <section className="oauth-panel">
    <div className="oauth-heading"><h1>Email verification needs attention</h1></div>
    <Banner tone="danger">{callbackFailure || "This verification link is expired or invalid. Request a new email to continue."}</Banner>
    <Link to="/resend-verification">Resend verification email</Link>
    <Link to="/sign-in">Go to sign in →</Link>
  </section>;
  async function finish() {
    setBusy(true); setError("");
    try {
      await signOut("local");
      navigate("/sign-in", { replace: true });
    } catch { setError("Unable to finish verification. Please try again."); }
    finally { setBusy(false); }
  }
  return <section className="oauth-panel">
    <div className="oauth-heading"><h1>Email verified</h1><p>Your email is verified. Sign in to start using MeoDesk.</p></div>
    {error && <Banner tone="danger">{error}</Banner>}
    <Button loading={busy} onClick={() => { void finish(); }}>Go to sign in →</Button>
  </section>;
}
