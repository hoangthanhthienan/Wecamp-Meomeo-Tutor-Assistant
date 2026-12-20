import { useEffect, useRef, useState } from "react";

const PHRASE = ["Classes", "Students", "Schedule", "Attendance", "Make-up lessons", "Tuition"]
  .map((word) => `${word}  ✳  `)
  .join("");
/** Enough copies to cover the whole path while one copy slides past. */
const COPIES = 6;

/*
 * The path is written in pieces so that the strand passing over the crossing can be drawn
 * a second time, on top, with its own lettering. TOP is the last part of the loop's curve
 * (C805 36 795 142 940 161) split at 60%.
 */
const BEFORE_TOP =
  "M-80 70 C140 10 380 30 500 95 S700 180 860 150 C975 128 965 36 885 36 C837 36 818.2 73.2 824.3 103.7";
const TOP = "C830.4 134.2 861.4 149.8 940 161";
const PATH = `${BEFORE_TOP} ${TOP} C1140 186 1260 50 1520 80`;
const TOP_PATH = `M824.3 103.7 ${TOP}`;

/** A ribbon that snakes across the page with the feature names running along it. Decorative. */
export function LoopRibbon() {
  const unit = useRef<SVGTextElement>(null);
  const beforeTop = useRef<SVGPathElement>(null);
  /** `phrase` is one repeat of the text; `top` is how far along the path the top strand starts. */
  const [size, setSize] = useState({ phrase: 0, top: 0 });
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  // The loop is seamless only if the text slides by exactly one phrase, so measure it.
  useEffect(() => {
    let active = true;
    const measure = () =>
      active &&
      setSize({
        phrase: unit.current?.getComputedTextLength?.() ?? 0,
        top: beforeTop.current?.getTotalLength?.() ?? 0,
      });
    measure();
    void document.fonts?.ready.then(measure);
    return () => {
      active = false;
    };
  }, []);

  const lettering = (href: string, pathStart: number) => (
    <text className="landing-ribbon__text" dominantBaseline="central" xmlSpace="preserve">
      <textPath href={href} startOffset={-size.phrase - pathStart}>
        {PHRASE.repeat(COPIES)}
        {!still && size.phrase > 0 && (
          <animate
            attributeName="startOffset"
            from={-size.phrase - pathStart}
            to={-pathStart}
            dur="24s"
            repeatCount="indefinite"
          />
        )}
      </textPath>
    </text>
  );

  return (
    <div className="landing-ribbon" aria-hidden="true">
      <svg viewBox="0 0 1440 195" focusable="false">
        <path ref={beforeTop} d={BEFORE_TOP} fill="none" />
        <path id="landing-ribbon-path" className="landing-ribbon__band" d={PATH} />
        <text ref={unit} className="landing-ribbon__text" visibility="hidden" xmlSpace="preserve">
          {PHRASE}
        </text>
        {lettering("#landing-ribbon-path", 0)}
        {/* Where the ribbon crosses itself, this strand and its lettering pass over the other. */}
        <path id="landing-ribbon-top" className="landing-ribbon__band" d={TOP_PATH} />
        {size.top > 0 && lettering("#landing-ribbon-top", size.top)}
      </svg>
    </div>
  );
}
