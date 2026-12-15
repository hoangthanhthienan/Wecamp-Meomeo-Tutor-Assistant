import type { InputHTMLAttributes } from "react";

import { cx } from "../../lib/cx";

type SwitchProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label: string;
  hint?: string;
};

export function Switch({ label, hint, className, disabled, ...rest }: SwitchProps) {
  return (
    <label className={cx("pw-switch", disabled && "is-disabled", className)}>
      <input
        type="checkbox"
        role="switch"
        className="pw-switch__input"
        disabled={disabled}
        {...rest}
      />
      <span className="pw-switch__track" aria-hidden="true">
        <span className="pw-switch__thumb" />
      </span>
      <span className="pw-check__text">
        <span className="pw-check__label">{label}</span>
        {hint && <span className="pw-check__hint">{hint}</span>}
      </span>
    </label>
  );
}
