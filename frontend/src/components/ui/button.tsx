import type { ButtonHTMLAttributes, ReactNode } from "react";

import { cx } from "../../lib/cx";
import { Icon, type IconName } from "./icon";

export type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "danger-solid";
  size?: "sm" | "md" | "lg";
  icon?: IconName;
  iconAfter?: IconName;
  iconOnly?: boolean;
  loading?: boolean;
  children?: ReactNode;
};

export function Button({
  variant = "primary",
  size = "md",
  icon,
  iconAfter,
  iconOnly,
  loading,
  children,
  className,
  disabled,
  type = "button",
  ...rest
}: ButtonProps) {
  const iconSize = size === "sm" ? 16 : 20;

  return (
    <button
      type={type}
      className={cx(
        "pw-btn",
        `pw-btn--${variant}`,
        `pw-btn--${size}`,
        iconOnly && "pw-btn--icon",
        className,
      )}
      disabled={disabled || loading}
      aria-busy={loading ? "true" : undefined}
      {...rest}
    >
      {loading ? (
        <span className="pw-spinner" aria-hidden="true" />
      ) : (
        icon && <Icon name={icon} size={iconSize} />
      )}
      {!iconOnly && children != null && <span>{children}</span>}
      {iconAfter && !loading && <Icon name={iconAfter} size={iconSize} />}
    </button>
  );
}
