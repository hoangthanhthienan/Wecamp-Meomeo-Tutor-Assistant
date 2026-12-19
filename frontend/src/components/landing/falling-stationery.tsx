import type { CSSProperties } from "react";

import "./paper.css";

type Kind = "pencil" | "ruler" | "clip" | "eraser" | "star" | "notebook" | "crayon";

/** Flat 2D stationery. Fills come from the pop palette; the dark strokes use `on-accent`. */
function Item({ kind }: { kind: Kind }) {
  switch (kind) {
    case "pencil":
      return (
        <svg viewBox="0 0 20 100">
          <rect x="3" y="0" width="14" height="10" rx="4" fill="var(--pop-pink)" />
          <rect x="3" y="9" width="14" height="7" fill="var(--line-strong)" />
          <rect x="3" y="16" width="14" height="62" fill="var(--pop-yellow)" />
          <rect x="8.5" y="16" width="3" height="62" fill="var(--pop-peach)" opacity="0.7" />
          <path d="M3 78h14l-7 20z" fill="var(--pop-peach)" />
          <path d="M7.6 91h4.8L10 98z" fill="var(--on-accent)" />
        </svg>
      );
    case "ruler":
      return (
        <svg viewBox="0 0 24 110">
          <rect x="1" y="1" width="22" height="108" rx="4" fill="var(--pop-mint)" />
          <g stroke="var(--on-accent)" strokeWidth="1.6" strokeLinecap="round">
            {Array.from({ length: 10 }, (_, i) => (
              <line key={i} x1="1" x2={i % 2 ? 7 : 11} y1={9 + i * 10} y2={9 + i * 10} />
            ))}
          </g>
        </svg>
      );
    case "clip":
      return (
        <svg viewBox="0 0 30 70">
          <path
            d="M20 20v30a6 6 0 0 1-12 0V14a9 9 0 0 1 18 0v38a12 12 0 0 1-24 0V22"
            fill="none"
            stroke="var(--accent-strong)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </svg>
      );
    case "eraser":
      return (
        <svg viewBox="0 0 60 34">
          <rect x="1" y="1" width="58" height="32" rx="7" fill="var(--pop-pink)" />
          <rect x="24" y="1" width="26" height="32" fill="var(--accent)" />
        </svg>
      );
    case "star":
      return (
        <svg viewBox="0 0 100 100">
          <path
            d="M50 4c5 22 12 34 46 46-34 12-41 24-46 46-5-22-12-34-46-46C38 38 45 26 50 4Z"
            fill="var(--pop-yellow)"
          />
        </svg>
      );
    case "notebook":
      return (
        <svg viewBox="0 0 60 76">
          <rect x="4" y="1" width="55" height="74" rx="7" fill="var(--pop-green)" />
          <rect x="16" y="14" width="34" height="12" rx="4" fill="var(--paper)" />
          <g fill="var(--paper)">
            {[12, 26, 40, 54, 66].map((y) => (
              <rect key={y} x="0" y={y} width="10" height="4" rx="2" />
            ))}
          </g>
        </svg>
      );
    case "crayon":
      return (
        <svg viewBox="0 0 22 80">
          <path d="M5 16 11 0l6 16z" fill="var(--pop-green)" />
          <rect x="3" y="16" width="16" height="62" rx="4" fill="var(--pop-green)" />
          <rect x="3" y="30" width="16" height="30" fill="var(--paper)" opacity="0.85" />
        </svg>
      );
  }
}

type Piece = {
  kind: Kind;
  /** Horizontal position, % of the layer. */
  x: number;
  size: number;
  /** Seconds for one fall. */
  fall: number;
  /** Negative delay so the sky is already full on load. */
  delay: number;
  spin: number;
  sway: number;
};

const PIECES: Piece[] = [
  { kind: "pencil", x: 4, size: 20, fall: 16, delay: -2, spin: 220, sway: 18 },
  { kind: "star", x: 12, size: 26, fall: 13, delay: -9, spin: 160, sway: 10 },
  { kind: "eraser", x: 21, size: 42, fall: 18, delay: -5, spin: -140, sway: 14 },
  { kind: "clip", x: 30, size: 20, fall: 14, delay: -12, spin: 260, sway: 22 },
  { kind: "ruler", x: 39, size: 18, fall: 20, delay: -1, spin: -200, sway: 12 },
  { kind: "notebook", x: 47, size: 34, fall: 17, delay: -14, spin: 120, sway: 16 },
  { kind: "crayon", x: 55, size: 16, fall: 15, delay: -7, spin: -240, sway: 20 },
  { kind: "star", x: 62, size: 20, fall: 12, delay: -3, spin: 200, sway: 8 },
  { kind: "pencil", x: 70, size: 18, fall: 19, delay: -10, spin: -180, sway: 18 },
  { kind: "clip", x: 77, size: 18, fall: 15, delay: -16, spin: 220, sway: 14 },
  { kind: "eraser", x: 84, size: 36, fall: 16, delay: -6, spin: 150, sway: 12 },
  { kind: "ruler", x: 91, size: 16, fall: 21, delay: -13, spin: 190, sway: 16 },
  { kind: "star", x: 97, size: 24, fall: 14, delay: -8, spin: -170, sway: 10 },
];

/** Pencils, rulers and clips drifting down behind the whole landing page, at 30% opacity. Hidden with reduced motion. */
export function FallingStationery() {
  return (
    <div className="landing-falling" aria-hidden="true">
      {PIECES.map((piece, index) => (
        <span
          key={index}
          className="landing-falling__piece"
          style={
            {
              left: `${piece.x}%`,
              width: piece.size,
              "--fall": `${piece.fall}s`,
              "--delay": `${piece.delay}s`,
              "--spin": `${piece.spin}deg`,
              "--sway": `${piece.sway}px`,
            } as CSSProperties
          }
        >
          <span className="landing-falling__sway">
            <Item kind={piece.kind} />
          </span>
        </span>
      ))}
    </div>
  );
}
