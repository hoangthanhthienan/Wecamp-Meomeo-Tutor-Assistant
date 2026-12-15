import { cx } from "../../lib/cx";
import { Button } from "./button";

type PaginationProps = {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  "aria-label"?: string;
  className?: string;
};

export function Pagination({
  page,
  pageCount,
  onChange,
  className,
  "aria-label": ariaLabel = "Pagination",
}: PaginationProps) {
  const visible = new Set<number>();
  [1, pageCount, page - 1, page, page + 1].forEach((p) => {
    if (p >= 1 && p <= pageCount) visible.add(p);
  });
  const numbers = Array.from(visible).sort((a, b) => a - b);
  const items: Array<number | string> = [];
  numbers.forEach((p, index) => {
    if (index && p - numbers[index - 1] > 1) items.push(`gap-${index}`);
    items.push(p);
  });

  return (
    <nav className={cx("pw-pager", className)} aria-label={ariaLabel}>
      <Button
        variant="ghost"
        size="sm"
        iconOnly
        icon="chevron-left"
        aria-label="Previous page"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      />
      {items.map((item) =>
        typeof item === "string" ? (
          <span key={item} className="pw-pager__gap" aria-hidden="true">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            className={cx("pw-pager__page pw-num", item === page && "is-current")}
            aria-current={item === page ? "page" : undefined}
            aria-label={`Page ${item}`}
            onClick={() => onChange(item)}
          >
            {item}
          </button>
        ),
      )}
      <Button
        variant="ghost"
        size="sm"
        iconOnly
        icon="chevron-right"
        aria-label="Next page"
        disabled={page >= pageCount}
        onClick={() => onChange(page + 1)}
      />
    </nav>
  );
}
