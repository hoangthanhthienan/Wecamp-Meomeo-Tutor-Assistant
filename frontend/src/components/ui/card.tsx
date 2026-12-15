import type { ElementType, HTMLAttributes, ReactNode } from "react";

import { cx } from "../../lib/cx";

type CardProps = Omit<HTMLAttributes<HTMLElement>, "children"> & {
  as?: ElementType;
  padding?: "none" | "sm" | "md" | "lg";
  tone?: "default" | "sunken" | "accent";
  interactive?: boolean;
  children?: ReactNode;
};

export function Card({
  as: Tag = "div",
  padding = "md",
  tone,
  interactive,
  className,
  children,
  ...rest
}: CardProps) {
  return (
    <Tag
      className={cx(
        "pw-card",
        `pw-card--p-${padding}`,
        tone && `pw-card--${tone}`,
        interactive && "pw-card--interactive",
        className,
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}
