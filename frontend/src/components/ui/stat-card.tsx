import { cx } from "../../lib/cx";
import { Card } from "./card";
import { Icon, type IconName } from "./icon";

type StatCardProps = {
  label: string;
  value: string;
  hint?: string;
  icon?: IconName;
  tone?: "default" | "sunken" | "accent";
  className?: string;
};

export function StatCard({ label, value, hint, icon, tone, className }: StatCardProps) {
  return (
    <Card className={cx("pw-stat", className)} tone={tone}>
      <div className="pw-stat__top">
        <span className="pw-stat__label">{label}</span>
        {icon && (
          <span className="pw-stat__icon">
            <Icon name={icon} size={18} />
          </span>
        )}
      </div>
      <div className="pw-stat__value pw-num">{value}</div>
      {hint && <div className="pw-stat__hint">{hint}</div>}
    </Card>
  );
}
