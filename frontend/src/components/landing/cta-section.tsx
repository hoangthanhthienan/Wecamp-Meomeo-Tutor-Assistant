import { Link } from "react-router-dom";

import { Icon } from "../ui/icon";
import { Reveal } from "./reveal";
import { Burst } from "./shapes";

/** One bento box with both ways in: register and sign in. It sits beside the FAQ. */
export function CtaCard() {
  return (
    <Reveal variant="pop" className="landing-cta">
      <Burst className="landing-cta__shape" />
      <h2 id="cta-title" className="landing-h2">
        Ready to bring order to <em>your lessons?</em>
      </h2>
      <div className="landing-cta__actions">
        <Link className="pw-btn pw-btn--primary pw-btn--lg" to="/register">
          Get started
          <Icon name="arrow-up-right" size={20} />
        </Link>
        <Link className="pw-btn pw-btn--secondary pw-btn--lg" to="/sign-in">
          Sign in
        </Link>
      </div>
    </Reveal>
  );
}
