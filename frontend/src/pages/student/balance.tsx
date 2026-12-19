import { useEffect, useState } from "react";

import { useAuth } from "../../auth/auth-context";
import { EmptyState } from "../../components/common/empty-state";
import { PageHeader } from "../../components/common/page-header";
import {
  Banner,
  Card,
  FeeBreakdown,
  Select,
  StatCard,
  StatusBadge,
  Table,
  type TableColumn,
} from "../../components/ui";
import {
  getStudentBalance,
  type StudentBalanceSummary,
  type StudentPaymentRecord,
} from "../../features/student-portal/student-portal-service";
import { formatDMY, parseISO } from "../../lib/date";
import { formatVND } from "../../lib/format";

function useNarrowScreen(): boolean {
  const query = "(max-width: 640px)";
  const [narrow, setNarrow] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia(query).matches
      : false,
  );
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const list = window.matchMedia(query);
    const update = () => setNarrow(list.matches);
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  }, []);
  return narrow;
}

const PAYMENT_COLUMNS: TableColumn<StudentPaymentRecord>[] = [
  {
    key: "paidAt",
    header: "Date",
    render: (row) => <span className="pw-num">{formatDMY(parseISO(row.paidAt))}</span>,
  },
  { key: "className", header: "Class", strong: true },
  { key: "method", header: "Method" },
  {
    key: "amount",
    header: "Amount",
    align: "right",
    render: (row) => <span className="pw-num">{formatVND(row.amount)}</span>,
  },
  {
    key: "status",
    header: "Status",
    render: (row) => <StatusBadge status={row.status} />,
  },
];

export function StudentBalancePage() {
  const { profile } = useAuth();
  const narrow = useNarrowScreen();
  const [summary, setSummary] = useState<StudentBalanceSummary | null>(null);
  const [monthKey, setMonthKey] = useState<string>("");
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let cancelled = false;
    getStudentBalance()
      .then((data) => {
        if (cancelled) return;
        setSummary(data);
        setMonthKey(data.months[0]?.monthKey ?? "");
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const currentMonth = summary?.months.find((m) => m.monthKey === monthKey) ?? summary?.months[0] ?? null;
  const totalCharges = currentMonth
    ? currentMonth.rows.reduce((sum, row) => sum + (row.counted === false ? 0 : row.rate), 0)
    : 0;
  const balanceDue = currentMonth ? Math.max(totalCharges - currentMonth.paid, 0) : 0;

  return (
    <>
      <PageHeader
        title="Balance"
        description="Your tuition breakdown, prepaid sessions, and payment history."
        actions={
          summary && summary.months.length > 0 ? (
            <Select
              label=""
              aria-label="Select billing month"
              value={monthKey}
              onChange={(event) => setMonthKey(event.target.value)}
              options={summary.months.map((m) => ({ value: m.monthKey, label: m.monthLabel }))}
              className="student-month-select"
            />
          ) : undefined
        }
      />

      {status === "loading" && (
        <Card padding="lg">
          <p>Loading balance…</p>
        </Card>
      )}

      {status === "error" && (
        <Banner tone="danger" title="Could not load tuition balance">
          Refresh the page to try again.
        </Banner>
      )}

      {status === "ready" && (!summary || !currentMonth) && (
        <EmptyState
          title="No tuition records yet"
          body="Session fees and payment receipts will appear here once your classes start."
        />
      )}

      {status === "ready" && summary && currentMonth && (
        <div className="student-section">
          <div className="student-stats-grid">
            <StatCard
              label="Balance due"
              value={formatVND(balanceDue)}
              hint={balanceDue === 0 ? "All settled for this month" : `For ${currentMonth.monthLabel}`}
              icon="wallet"
            />
            <StatCard
              label="Paid"
              value={formatVND(currentMonth.paid)}
              hint={`Recorded in ${currentMonth.monthLabel}`}
              icon="check-circle"
            />
            <StatCard
              label="Prepaid sessions"
              value={`${summary.prepaidRemaining} left`}
              hint={summary.prepaidClassName}
              icon="repeat"
            />
          </div>

          <FeeBreakdown
            student={profile?.fullName ?? "Student"}
            month={currentMonth.monthLabel}
            paid={currentMonth.paid}
            rows={currentMonth.rows}
          />

          <section className="student-history">
            <h2 className="heading">Payment history</h2>
            <Table<StudentPaymentRecord>
              caption="Payment history"
              rowKey="id"
              rows={summary.payments}
              columns={
                narrow
                  ? [PAYMENT_COLUMNS[1], PAYMENT_COLUMNS[3], PAYMENT_COLUMNS[4]]
                  : PAYMENT_COLUMNS
              }
              empty="No payments recorded yet."
            />
          </section>
        </div>
      )}
    </>
  );
}
