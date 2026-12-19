import type { HTMLAttributes } from "react";
import { cx } from "../../lib/cx";

/** A pair of form fields, stacked on narrow screens. */
export function FieldRow({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pw-field-row", className)} {...props} />;
}
