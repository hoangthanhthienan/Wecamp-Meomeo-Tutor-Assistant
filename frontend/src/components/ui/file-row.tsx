import type { ReactNode } from "react";

import { cx } from "../../lib/cx";
import { Icon } from "./icon";

type FileRowProps = {
  name: string;
  type?: string;
  size?: string;
  sharedWith?: string;
  badge?: ReactNode;
  actions?: ReactNode;
  className?: string;
};

export function FileRow({ name, type, size, sharedWith, badge, actions, className }: FileRowProps) {
  const meta = [type, size, sharedWith].filter(Boolean).join(" · ");

  return (
    <div className={cx("pw-filerow", className)}>
      <span className="pw-filerow__icon">
        <Icon name="file" size={20} />
      </span>
      <div className="pw-filerow__main">
        <p className="pw-filerow__name">{name}</p>
        <p className="pw-filerow__meta">{meta}</p>
      </div>
      {badge}
      {actions && <div className="pw-filerow__actions">{actions}</div>}
    </div>
  );
}
