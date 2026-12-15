import { useId } from "react";

import { cx } from "../../lib/cx";
import { pad2 } from "../../lib/date";
import { FieldShell } from "./field-shell";
import { Icon } from "./icon";

type TimePickerProps = {
  label?: string;
  /** HH:mm, 24-hour */
  value?: string;
  onChange?: (time: string) => void;
  /** Minute step, default 15 */
  step?: number;
  hint?: string;
  error?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
};

export function TimePicker({
  label,
  value = "",
  onChange,
  step = 15,
  hint,
  error,
  disabled,
  id,
  className,
}: TimePickerProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const [hour = "", minute = ""] = value.split(":");
  const hours = Array.from({ length: 24 }, (_, index) => pad2(index));
  const minutes: string[] = [];
  for (let m = 0; m < 60; m += step) minutes.push(pad2(m));

  function change(nextHour: string, nextMinute: string) {
    onChange?.(`${nextHour || "00"}:${nextMinute || "00"}`);
  }

  return (
    <FieldShell id={fieldId} label={label} hint={hint} error={error} className={className}>
      <div className="pw-tp" role="group" aria-label={label}>
        <div className="pw-input-wrap">
          <select
            id={fieldId}
            className={cx("pw-input pw-select pw-tp__sel", error && "pw-input--error")}
            aria-label="Hour"
            value={hour}
            disabled={disabled}
            onChange={(event) => change(event.target.value, minute)}
          >
            {!hour && <option value="">--</option>}
            {hours.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <Icon name="chevron-down" size={20} className="pw-select__chev" />
        </div>
        <span className="pw-tp__colon" aria-hidden="true">:</span>
        <div className="pw-input-wrap">
          <select
            className={cx("pw-input pw-select pw-tp__sel", error && "pw-input--error")}
            aria-label="Minute"
            value={minute}
            disabled={disabled}
            onChange={(event) => change(hour, event.target.value)}
          >
            {!minute && <option value="">--</option>}
            {minutes.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <Icon name="chevron-down" size={20} className="pw-select__chev" />
        </div>
      </div>
    </FieldShell>
  );
}
