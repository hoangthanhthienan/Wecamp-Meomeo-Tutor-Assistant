import type { ReactNode } from "react";

import { cx } from "../../lib/cx";
import { Icon } from "./icon";

export type TableColumn<T> = {
  key: string;
  header: ReactNode;
  align?: "left" | "right";
  sortable?: boolean;
  strong?: boolean;
  width?: string;
  render?: (row: T) => ReactNode;
};

type TableProps<T> = {
  columns: TableColumn<T>[];
  rows: T[];
  rowKey?: keyof T;
  caption?: string;
  sortKey?: string;
  sortDir?: "asc" | "desc";
  onSort?: (key: string) => void;
  onRowClick?: (row: T) => void;
  selectedKey?: unknown;
  rowActions?: (row: T) => ReactNode;
  empty?: ReactNode;
  footer?: ReactNode;
  className?: string;
};

export function Table<T extends object>({
  columns,
  rows,
  rowKey,
  caption,
  sortKey,
  sortDir,
  onSort,
  onRowClick,
  selectedKey,
  rowActions,
  empty,
  footer,
  className,
}: TableProps<T>) {
  const columnCount = columns.length + (rowActions ? 1 : 0);

  return (
    <div className={cx("pw-tablewrap", className)}>
      <div className="pw-tablewrap__scroll">
        <table className={cx("pw-table", onRowClick && "pw-table--interactive")}>
          {caption && <caption className="pw-visually-hidden">{caption}</caption>}
          <thead>
            <tr>
              {columns.map((column) => {
                const sorted = sortKey === column.key;
                const ariaSort = column.sortable
                  ? sorted
                    ? sortDir === "desc"
                      ? "descending"
                      : "ascending"
                    : "none"
                  : undefined;
                return (
                  <th
                    key={column.key}
                    scope="col"
                    aria-sort={ariaSort}
                    className={cx(column.align === "right" && "pw-table__num")}
                    style={column.width ? { width: column.width } : undefined}
                  >
                    {column.sortable ? (
                      <button
                        type="button"
                        className="pw-table__sort"
                        onClick={() => onSort?.(column.key)}
                      >
                        <span>{column.header}</span>
                        <Icon
                          name={sorted && sortDir === "desc" ? "chevron-down" : "chevron-up"}
                          size={14}
                          className={cx("pw-table__sorticon", sorted && "is-on")}
                        />
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
              {rowActions && (
                <th scope="col" className="pw-table__actions">
                  <span className="pw-visually-hidden">Actions</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={columnCount} className="pw-table__empty">
                  {empty ?? "No results"}
                </td>
              </tr>
            )}
            {rows.map((row, index) => {
              const key = rowKey ? (row[rowKey] as string | number) : index;
              const selected = selectedKey != null && selectedKey === key;
              return (
                <tr
                  key={key}
                  className={selected ? "is-selected" : undefined}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={cx(
                        column.align === "right" && "pw-table__num pw-num",
                        column.strong && "pw-table__strong",
                      )}
                    >
                      {column.render
                        ? column.render(row)
                        : (row[column.key as keyof T] as ReactNode)}
                    </td>
                  ))}
                  {rowActions && (
                    <td
                      className="pw-table__actions"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {rowActions(row)}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {footer && <div className="pw-tablewrap__foot">{footer}</div>}
    </div>
  );
}
