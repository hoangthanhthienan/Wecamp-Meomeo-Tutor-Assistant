import { Link } from "react-router-dom";

import { Icon } from "../ui/icon";
import { HeroArt } from "./hero-art";

export function HeroSection() {
  return (
    <section id="meet" className="landing-hero" aria-labelledby="hero-title">
      <div className="landing-container landing-hero__inner">
        <div className="landing-hero__copy">
          <h1 id="hero-title" className="landing-hero__title">
            Run your tutoring <em>without the chaos</em>
          </h1>
          <p className="landing-hero__lead">
            MeoDesk keeps your classes, students, schedule, attendance and tuition in one friendly
            place, so you can spend your time teaching.
          </p>
          <div className="landing-hero__actions">
            <Link className="pw-btn pw-btn--primary pw-btn--lg" to="/register">
              Get started
              <Icon name="arrow-up-right" size={20} />
            </Link>
            <a className="pw-btn pw-btn--secondary pw-btn--lg" href="#features">
              See what it does
            </a>
          </div>
        </div>

        <HeroArt />
      </div>
    </section>
  );
}
