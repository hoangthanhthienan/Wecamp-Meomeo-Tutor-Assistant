import { useEffect, useRef, type InputHTMLAttributes } from "react";

import { cx } from "../../lib/cx";
import { Icon } from "./icon";

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label: string;
  hint?: string;
  indeterminate?: boolean;
};

export function Checkbox({
  label,
  hint,
  indeterminate,
  className,
  disabled,
  ...rest
}: CheckboxProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = !!indeterminate;
  }, [indeterminate]);

  return (
    <label className={cx("pw-check", disabled && "is-disabled", className)}>
      <input
        type="checkbox"
        ref={inputRef}
        className="pw-check__input"
        disabled={disabled}
        {...rest}
      />
      <span className="pw-check__box" aria-hidden="true">
        <Icon name={indeterminate ? "minus" : "check"} size={16} />
      </span>
      <span className="pw-check__text">
        <span className="pw-check__label">{label}</span>
        {hint && <span className="pw-check__hint">{hint}</span>}
      </span>
    </label>
  );
}
