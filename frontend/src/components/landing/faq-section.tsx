import { Icon } from "../ui/icon";
import { CtaCard } from "./cta-section";
import { FAQS } from "./landing-content";
import { Reveal } from "./reveal";

/** FAQ on one half, the sign-up and sign-in box on the other. They stack on small screens. */
export function FaqSection() {
  return (
    <section id="faq" className="landing-section" aria-labelledby="faq-title">
      <div className="landing-container landing-faq">
        <div className="landing-faq__questions">
          <Reveal className="landing-section__head">
            <h2 id="faq-title" className="landing-h2">
              Good <em>questions</em>
            </h2>
          </Reveal>
          <div className="landing-faq__list">
            {FAQS.map((faq, index) => (
              <Reveal as="details" delay={index * 90} key={faq.id} className="landing-faq__item">
                <summary>
                  {faq.question}
                  <Icon name="chevron-down" size={20} />
                </summary>
                <p>{faq.answer}</p>
              </Reveal>
            ))}
          </div>
        </div>
        <CtaCard />
      </div>
    </section>
  );
}
