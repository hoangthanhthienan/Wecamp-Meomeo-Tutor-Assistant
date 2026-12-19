import { useEffect, useRef, useState, type CSSProperties } from "react";

import { cx } from "../../lib/cx";
import { Icon } from "../ui/icon";
import { AttendanceScreen, FeesScreen, ScheduleScreen, StudentScreen } from "./demo-screens";
import { DEMO_STEPS, type DemoStep } from "./landing-content";
import { Reveal } from "./reveal";

const SCREENS: Record<DemoStep["id"], () => React.JSX.Element> = {
  schedule: ScheduleScreen,
  attendance: AttendanceScreen,
  fees: FeesScreen,
  student: StudentScreen,
};

/**
 * A product tour laid out as a stack of folders. The first folder starts open; the others stay
 * closed, so the section is easy to scroll past. Opening a folder plays the demo for that step.
 */
export function DemoSection() {
  const [open, setOpen] = useState<number | null>(0);
  /** The folder that is animating shut. Its demo stays mounted until the panel has collapsed. */
  const [closing, setClosing] = useState<number | null>(null);
  /** Bumped to restart a demo from the beginning. */
  const [run, setRun] = useState(0);
  const section = useRef<HTMLElement>(null);

  // The first demo would otherwise play out at page load, before anyone scrolls down to it:
  // restart it the first time the section comes into view.
  useEffect(() => {
    const node = section.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setRun((value) => value + 1);
        observer.disconnect();
      },
      // Fires once the section reaches the upper 60% of the screen, however tall the section is.
      { rootMargin: "0px 0px -40% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const toggle = (index: number) => {
    setClosing(open);
    if (open === index) {
      setOpen(null);
    } else {
      setOpen(index);
      setRun((value) => value + 1);
    }
  };

  return (
    <section id="demo" ref={section} className="landing-section landing-demo" aria-labelledby="demo-title">
      <div className="landing-container">
        <Reveal className="landing-section__head">
          <h2 id="demo-title" className="landing-h2">
            A day at your desk, <em>in four folders</em>
          </h2>
          <p className="landing-demo__hint">Open a folder to watch that part of MeoDesk at work, or scroll on.</p>
        </Reveal>

        <Reveal className="landing-folders">
          {DEMO_STEPS.map((step, index) => {
            const isOpen = open === index;
            const Screen = SCREENS[step.id];
            const panelId = `demo-panel-${step.id}`;
            return (
              <div
                key={step.id}
                className={cx("landing-folder", `landing-folder--${step.id}`, isOpen && "is-open")}
                style={{ "--i": index } as CSSProperties}
              >
                <h3 className="landing-folder__head">
                  <button
                    type="button"
                    className="landing-folder__tab"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggle(index)}
                  >
                    <span className="landing-folder__num pw-num">0{index + 1}</span>
                    <span className="landing-folder__label">{step.title}</span>
                    <Icon name="chevron-down" size={18} />
                  </button>
                </h3>
                <div
                  id={panelId}
                  className="landing-folder__panel"
                  role="region"
                  aria-label={step.title}
                  onTransitionEnd={(event) => {
                    if (event.target === event.currentTarget && !isOpen && closing === index) setClosing(null);
                  }}
                >
                  <div className="landing-folder__inner">
                    {(isOpen || closing === index) && (
                      <div className="landing-folder__content">
                        <div className="landing-folder__copy">
                          <p>{step.body}</p>
                          {isOpen && (
                            <button
                              type="button"
                              className="pw-btn pw-btn--secondary pw-btn--sm"
                              onClick={() => setRun((value) => value + 1)}
                            >
                              Play again
                            </button>
                          )}
                        </div>
                        <div className="landing-demo__stage" aria-hidden="true" inert>
                          <Screen key={isOpen ? run : "closing"} />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
}
