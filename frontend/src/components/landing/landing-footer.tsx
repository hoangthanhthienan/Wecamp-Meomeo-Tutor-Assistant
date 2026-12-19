import { Link } from "react-router-dom";

import { Brand } from "../layout/brand";

export function LandingFooter() {
  return (
    <footer className="landing-footer">
      <div className="landing-container landing-footer__inner">
        <Brand to="/home" />
        <nav aria-label="Footer">
          <Link to="/sign-in">Sign in</Link>
          <Link to="/register">Create account</Link>
        </nav>
        <p>© {new Date().getFullYear()} MeoDesk</p>
      </div>
    </footer>
  );
}
