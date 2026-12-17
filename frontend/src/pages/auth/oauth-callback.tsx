import { Link, Navigate } from "react-router-dom";
import { useAuth, homeFor } from "../../auth/auth-context";
import { Button } from "../../components/ui/button";
import { Banner } from "../../components/ui/banner";
import { Icon } from "../../components/ui/icon";
import { oauthDestination } from "../../auth/oauth";
import { LogoLoader } from "../../components/common/logo-loader";
import "./oauth.css";

export function OAuthCallbackPage() {
  const { session, profile, loading, recovering, needsOnboarding, callbackFailure, error, retry } = useAuth();
  if (recovering) return <Navigate to="/reset-password" replace />;
  const destination = oauthDestination({ loading, failed: Boolean(callbackFailure), hasSession: Boolean(session), hasProfile: Boolean(profile), needsOnboarding });
  if (destination === "onboarding") return <Navigate to="/onboarding" replace />;
  if (destination === "workspace" && profile) return <Navigate to={homeFor(profile.role)} replace />;
  if (loading) return <section className="oauth-panel">
    <LogoLoader message="Finishing your Google sign-in..." detail="Checking your MeoDesk account..." />
    <ol className="oauth-steps" aria-label="Account setup steps">
      <li aria-current="step"><span>1</span>Sign in</li>
      <li><span>2</span>Your profile</li>
      <li><span>3</span>Workspace</li>
    </ol>
  </section>;
  const failure = callbackFailure || (!session ? "We could not restore your sign-in. The link may have expired or been opened in another browser." : error || "We could not load your account. Please try again.");
  return <section className="oauth-panel" aria-labelledby="callback-title">
    <div className="oauth-emblem oauth-emblem--error">
      <Icon name="alert" size={30} />
    </div>
    <div className="oauth-heading">
      <h1 id="callback-title">Let us get you signed in.</h1>
      <p>Your workspace will be here when you are ready to try again.</p>
    </div>
    <Banner tone="danger" title="Sign-in needs attention">{failure}</Banner>
    <div className="oauth-actions">
      {session && !callbackFailure && <Button onClick={retry} icon="repeat">Try again</Button>}
      <Link className="oauth-return" to="/sign-in">Back to sign in <Icon name="chevron-right" size={16} /></Link>
      {!profile && <Link className="oauth-return" to="/register">Create a MeoDesk account</Link>}
    </div>
    <p className="oauth-footnote"><Icon name="book" size={16} /> More time for learning. A little less admin.</p>
  </section>;
}
