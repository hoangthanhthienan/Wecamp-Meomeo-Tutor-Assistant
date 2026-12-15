import { cx } from "../../lib/cx";
import { Icon, type IconName } from "./icon";

type SegmentedControlProps = {
  options: {
    value: string;
    label: string;
    icon?: IconName;
    tone?: "success" | "danger";
  }[];
  value: string;
  onChange: (value: string) => void;
  "aria-label": string;
  className?: string;
};

export function SegmentedControl({
  options,
  value,
  onChange,
  className,
  "aria-label": ariaLabel,
}: SegmentedControlProps) {
  return (
    <div
      className={cx("pw-seg", className)}
      role="radiogroup"
      aria-label={ariaLabel}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            className={cx(
              "pw-seg__item",
              selected && "is-selected",
              selected && option.tone && `pw-seg__item--${option.tone}`,
            )}
            onClick={() => onChange(option.value)}
          >
            {option.icon && <Icon name={option.icon} size={16} />}
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
