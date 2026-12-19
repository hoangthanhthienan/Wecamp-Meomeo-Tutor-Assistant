import { Link } from "react-router-dom";

import { homeFor, useAuth } from "../../auth/auth-context";
import { Brand } from "../layout/brand";
import { NAV_LINKS } from "./landing-content";

export function LandingHeader() {
  const { profile } = useAuth();

  return (
    <header className="landing-header">
      <div className="landing-container landing-header__inner">
        <Brand to="/home" />
        <nav className="landing-header__nav" aria-label="Main">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>
        <div className="landing-header__actions">
          {profile ? (
            <Link className="pw-btn pw-btn--primary" to={homeFor(profile.role)}>
              Open MeoDesk
            </Link>
          ) : (
            <>
              <Link className="pw-btn pw-btn--ghost landing-header__signin" to="/sign-in">
                Sign in
              </Link>
              <Link className="pw-btn pw-btn--primary" to="/register">
                Get started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
