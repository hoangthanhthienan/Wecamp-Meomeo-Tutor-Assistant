import { Link, Navigate } from "react-router-dom";
import { useAuth, homeFor } from "../../auth/auth-context";
import { Button } from "../../components/ui/button";
import { Banner } from "../../components/ui/banner";
import { Icon } from "../../components/ui/icon";
import { oauthDestination } from "../../auth/oauth";
import "./oauth.css";

export function OAuthCallbackPage() {
  const { session, profile, loading, needsOnboarding, callbackFailure, error, retry } = useAuth();
  const destination = oauthDestination({ loading, failed: Boolean(callbackFailure), hasSession: Boolean(session), hasProfile: Boolean(profile), needsOnboarding });
  if (destination === "onboarding") return <Navigate to="/onboarding" replace />;
  if (destination === "workspace" && profile) return <Navigate to={homeFor(profile.role)} replace />;
  const failure = callbackFailure || (!session ? "We could not restore your sign-in. The link may have expired or been opened in another browser." : error || "We could not load your account. Please try again.");
  return <section className="oauth-panel" aria-labelledby="callback-title" aria-busy={loading}>
    <div className={`oauth-emblem ${loading ? "oauth-emblem--loading" : "oauth-emblem--error"}`}>
      <Icon name={loading ? "link" : "alert"} size={30} />
    </div>
    <div className="oauth-heading">
      <span className="oauth-eyebrow">YOUR MEODESK WORKSPACE</span>
      <h1 id="callback-title">{loading ? "A little closer to your next lesson." : "Let us get you signed in."}</h1>
      <p>{loading ? "We are finishing your Google sign-in. If you are new here, you will choose how you want to use MeoDesk next." : "Your workspace will be here when you are ready to try again."}</p>
    </div>
    {loading ? <>
      <div className="oauth-progress" role="status"><span className="pw-spinner" aria-hidden="true" /> Connecting your account...</div>
      <ol className="oauth-steps" aria-label="Account setup steps">
        <li aria-current="step"><span>1</span>Sign in</li>
        <li><span>2</span>Your profile</li>
        <li><span>3</span>Workspace</li>
      </ol>
    </> : <>
      <Banner tone="danger" title="Sign-in needs attention">{failure}</Banner>
      <div className="oauth-actions">
        {session && !callbackFailure && <Button onClick={retry} icon="repeat">Try again</Button>}
        <Link className="oauth-return" to="/sign-in">Back to sign in <Icon name="chevron-right" size={16} /></Link>
      </div>
    </>}
    <p className="oauth-footnote"><Icon name="book" size={16} /> More time for learning. A little less admin.</p>
  </section>;
}
