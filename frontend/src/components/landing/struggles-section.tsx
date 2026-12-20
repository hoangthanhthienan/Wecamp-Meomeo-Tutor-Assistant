import { Reveal } from "./reveal";

/** The first thing on the page: what a tutor's week feels like, told on scraps of paper. */
export function StrugglesSection() {
  return (
    <section className="landing-struggles" aria-labelledby="struggles-title">
      <div className="landing-container">
        <h2 id="struggles-title" className="landing-h2 landing-struggles__title">
          Teaching is the part you love, <em>but everything around it wears you{"\u00a0"}out.</em>
        </h2>
        <div className="landing-struggles__board">
          <Reveal variant="pop" className="scrap scrap--card">
            <span className="scrap__holes" aria-hidden="true">
              <i /> <i /> <i /> <i />
            </span>
            <p>
              I became a tutor to teach. So why do my evenings go to keeping track of everything
              else?
            </p>
          </Reveal>
          <Reveal variant="pop" delay={150} className="scrap scrap--memo">
            <p>Did I note it down? Did I tell them? Where did I even write it?</p>
          </Reveal>
          <Reveal variant="pop" delay={250} className="scrap scrap--label">
            <p>There has to be a simpler way.</p>
          </Reveal>
          <Reveal variant="pop" delay={350} className="scrap scrap--doodle">
            <p>One more thing to remember...</p>
          </Reveal>
        </div>
        <p className="landing-struggles__next">
          <a href="#meet">Meet MeoDesk, one desk for all of it</a>
        </p>
      </div>
    </section>
  );
}
