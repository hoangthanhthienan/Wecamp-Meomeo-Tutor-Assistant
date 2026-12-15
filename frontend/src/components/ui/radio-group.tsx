import { useId } from "react";

import { cx } from "../../lib/cx";
import { Icon } from "./icon";

type RadioGroupProps = {
  legend?: string;
  options: { value: string; label: string; hint?: string; disabled?: boolean }[];
  value?: string;
  onChange?: (value: string) => void;
  inline?: boolean;
  error?: string;
  name?: string;
  className?: string;
};

export function RadioGroup({
  legend,
  options,
  value,
  onChange,
  inline,
  error,
  name,
  className,
}: RadioGroupProps) {
  const autoName = useId();
  const groupName = name ?? autoName;

  return (
    <fieldset className={cx("pw-fieldset", className)}>
      {legend && <legend className="pw-label">{legend}</legend>}
      <div className={cx("pw-radios", inline && "pw-radios--inline")}>
        {options.map((option) => (
          <label
            key={option.value}
            className={cx("pw-check pw-check--radio", option.disabled && "is-disabled")}
          >
            <input
              type="radio"
              className="pw-check__input"
              name={groupName}
              value={option.value}
              checked={value === option.value}
              disabled={option.disabled}
              onChange={() => onChange?.(option.value)}
            />
            <span className="pw-check__box" aria-hidden="true" />
            <span className="pw-check__text">
              <span className="pw-check__label">{option.label}</span>
              {option.hint && <span className="pw-check__hint">{option.hint}</span>}
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p className="pw-field__msg pw-field__msg--error">
          <Icon name="alert" size={16} />
          <span>{error}</span>
        </p>
      )}
    </fieldset>
  );
}
