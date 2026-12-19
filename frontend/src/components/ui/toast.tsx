import { useEffect, type ReactNode } from "react";

import { cx } from "../../lib/cx";
import { FEEDBACK_ICON, type FeedbackTone } from "./feedback";
import { Button } from "./button";
import { Icon } from "./icon";

type ToastProps = {
  tone?: FeedbackTone;
  title: string;
  action?: ReactNode;
  onDismiss?: () => void;
  className?: string;
  children?: ReactNode;
};

export function Toast({
  tone = "info",
  title,
  action,
  onDismiss,
  className,
  children,
}: ToastProps) {
  return (
    <div className={cx("pw-toast", `pw-toast--${tone}`, className)} role="status">
      <Icon name={FEEDBACK_ICON[tone]} size={20} className="pw-toast__icon" />
      <div className="pw-toast__main">
        <p className="pw-toast__title">{title}</p>
        {children && <p className="pw-toast__body">{children}</p>}
      </div>
      {action && <div className="pw-toast__action">{action}</div>}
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

export type ToastItem = {
  id: string | number;
  tone?: FeedbackTone;
  title: string;
  body?: string;
  action?: ReactNode;
};

type ToastRegionProps = {
  toasts: ToastItem[];
  onDismiss?: (id: string | number) => void;
  inline?: boolean;
  /** Dismiss each toast after this many milliseconds. Off by default. */
  autoDismissMs?: number;
};

export function ToastRegion({ toasts, onDismiss, inline, autoDismissMs }: ToastRegionProps) {
  // One timer per toast, restarted only when the set of toasts changes.
  useEffect(() => {
    if (!autoDismissMs || !onDismiss) return;
    const timers = toasts.map((toast) => window.setTimeout(() => onDismiss(toast.id), autoDismissMs));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [toasts, autoDismissMs, onDismiss]);

  return (
    <div
      className={cx("pw-toastregion", inline && "pw-toastregion--inline")}
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          tone={toast.tone}
          title={toast.title}
          action={toast.action}
          onDismiss={() => onDismiss?.(toast.id)}
        >
          {toast.body}
        </Toast>
      ))}
    </div>
  );
}
