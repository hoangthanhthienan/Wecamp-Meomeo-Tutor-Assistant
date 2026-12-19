import { cx } from "../../lib/cx";
import { Reveal } from "./reveal";
import { FEATURES, type FeatureShape } from "./landing-content";
import { Blob, Burst, Half, Squiggle } from "./shapes";

function Shape({ kind }: { kind: FeatureShape }) {
  const className = cx("landing-card__shape", `landing-card__shape--${kind}`);
  if (kind === "burst") return <Burst className={className} />;
  if (kind === "blob") return <Blob className={className} />;
  if (kind === "half") return <Half className={className} />;
  return <Squiggle className={className} />;
}

export function FeaturesSection() {
  return (
    <section id="features" className="landing-section" aria-labelledby="features-title">
      <div className="landing-container">
        <Reveal className="landing-section__head landing-section__head--center">
          <h2 id="features-title" className="landing-h2">
            Everything a tutor juggles, <em>in one place</em>
          </h2>
        </Reveal>
        <ul className="landing-bento">
          {FEATURES.map((feature, index) => (
            <Reveal
              as="li"
              variant="pop"
              delay={(index % 3) * 110}
              key={feature.id}
              className={cx("landing-card", `landing-card--${feature.tone}`, feature.wide && "landing-card--wide")}
            >
              <span className="landing-card__tag">{feature.tag}</span>
              <h3 className="landing-card__title">
                {feature.title}
                <span className="landing-card__accent">{feature.accent}</span>
              </h3>
              <p className="landing-card__body">{feature.body}</p>
              <Shape kind={feature.shape} />
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
