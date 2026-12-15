import type { ReactNode } from "react";

import { cx } from "../../lib/cx";
import { Button } from "./button";
import { FEEDBACK_ICON, type FeedbackTone } from "./feedback";
import { Icon } from "./icon";

type BannerProps = {
  tone?: FeedbackTone;
  title?: string;
  action?: ReactNode;
  onDismiss?: () => void;
  className?: string;
  children?: ReactNode;
};

export function Banner({
  tone = "info",
  title,
  action,
  onDismiss,
  className,
  children,
}: BannerProps) {
  return (
    <div
      className={cx("pw-banner", `pw-banner--${tone}`, className)}
      role={tone === "danger" || tone === "warning" ? "alert" : "status"}
    >
      <Icon name={FEEDBACK_ICON[tone]} size={20} className="pw-banner__icon" />
      <div className="pw-banner__main">
        {title && <p className="pw-banner__title">{title}</p>}
        {children && <div className="pw-banner__body">{children}</div>}
      </div>
      {action && <div className="pw-banner__action">{action}</div>}
      {onDismiss && (
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          icon="x"
          aria-label="Dismiss"
          onClick={onDismiss}
        />
      )}
    </div>
  );
}
