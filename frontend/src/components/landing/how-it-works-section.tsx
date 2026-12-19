import { STEPS } from "./landing-content";
import { Reveal } from "./reveal";

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="landing-section" aria-labelledby="how-title">
      <div className="landing-container">
        <Reveal className="landing-section__head">
          <h2 id="how-title" className="landing-h2">
            Up and running in <em>three steps</em>
          </h2>
        </Reveal>
        <ol className="landing-steps">
          {STEPS.map((step, index) => (
            <Reveal as="li" delay={index * 140} key={step.id} className="landing-step">
              <span className="landing-step__number" aria-hidden="true">
                {index + 1}
              </span>
              <h3 className="landing-step__title">{step.title}</h3>
              <p className="landing-step__body">{step.body}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
