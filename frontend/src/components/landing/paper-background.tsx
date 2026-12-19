import "./paper.css";

/**
 * Lined notebook paper behind the landing page, drawn as vectors: hand-drawn blue rules from an SVG
 * pattern and a red margin line. Colours come from CSS variables so dark mode can soften them.
 */
export function PaperBackground() {
  return (
    <div className="landing-paper" aria-hidden="true">
      <svg className="landing-paper__rules" width="100%" height="100%" focusable="false">
        <defs>
          <pattern id="landing-paper-rule" width="640" height="34" patternUnits="userSpaceOnUse">
            {/* A slightly wobbly line, so it reads as printed paper rather than a grid. */}
            <path
              d="M0 33.2C80 32.6 160 33.8 240 33.1S400 32.5 480 33.3 600 33.6 640 33.2"
              fill="none"
              stroke="var(--paper-rule)"
              strokeWidth="1.4"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#landing-paper-rule)" />
      </svg>
      <span className="landing-paper__margin" />
    </div>
  );
}
