import type { ReactNode } from "react";

import { cx } from "../../lib/cx";

type EmptyStateProps = {
  title: string;
  body?: string;
  action?: ReactNode;
  /** Custom illustration; pass `null` to hide the default one. */
  art?: ReactNode | null;
  className?: string;
};

function EmptyArt() {
  return (
    <svg
      className="pw-empty__art"
      viewBox="-3 0 160 112"
      width={160}
      height={112}
      aria-hidden="true"
    >
      <circle cx={56} cy={60} r={44} className="pw-fill-peach" />
      <rect x={78} y={20} width={64} height={40} rx={20} className="pw-fill-pink" />
      <path
        d="M100 112a36 36 0 0 1 72 0z"
        transform="translate(-36 0)"
        className="pw-fill-yellow"
      />
      <circle cx={120} cy={84} r={14} className="pw-fill-mint" />
    </svg>
  );
}

export function EmptyState({ title, body, action, art, className }: EmptyStateProps) {
  return (
    <div className={cx("pw-empty", className)}>
      {art === undefined ? <EmptyArt /> : art}
      <h3 className="pw-empty__title">{title}</h3>
      {body && <p className="pw-empty__body">{body}</p>}
      {action && <div className="pw-empty__action">{action}</div>}
    </div>
  );
}
