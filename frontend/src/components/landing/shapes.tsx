import { cx } from "../../lib/cx";

type ShapeProps = { className?: string };

/** Decorative shapes. They take their colour from `color` in CSS. */
export function Burst({ className }: ShapeProps) {
  return (
    <svg className={cx("landing-shape", className)} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <g fill="currentColor">
        <ellipse cx="50" cy="50" rx="12" ry="46" />
        <ellipse cx="50" cy="50" rx="12" ry="46" transform="rotate(45 50 50)" />
        <ellipse cx="50" cy="50" rx="12" ry="46" transform="rotate(90 50 50)" />
        <ellipse cx="50" cy="50" rx="12" ry="46" transform="rotate(135 50 50)" />
      </g>
    </svg>
  );
}

export function Blob({ className }: ShapeProps) {
  return (
    <svg className={cx("landing-shape", className)} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M47 4C66 0 90 12 96 34c6 22-6 42-26 56-19 13-47 10-62-8C-6 64 2 36 14 20 24 8 34 6 47 4Z"
      />
    </svg>
  );
}

export function Half({ className }: ShapeProps) {
  return (
    <svg className={cx("landing-shape", className)} viewBox="0 0 100 50" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M0 50a50 50 0 0 1 100 0Z" />
    </svg>
  );
}

export function Squiggle({ className }: ShapeProps) {
  return (
    <svg className={cx("landing-shape", className)} viewBox="0 0 120 40" aria-hidden="true" focusable="false">
      <path
        d="M4 20c10-18 20-18 30 0s20 18 30 0 20-18 30 0 14 12 22 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="8"
        strokeLinecap="round"
      />
    </svg>
  );
}
