import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { EmptyState } from "../../components/common/empty-state";
import { PageHeader } from "../../components/common/page-header";
import { Badge, Banner, Button, Card, Dialog, Select, StatCard, StatusBadge, Table, Tabs, TextField } from "../../components/ui";
import { formatDMY, parseISO, toISO } from "../../lib/date";
import { formatVND } from "../../lib/format";
import { TUITION_POLICY_LABELS } from "../../services/class-service";
import { PrepaidPreview } from "../../features/tuition/prepaid-preview";
import {
  billStatus, billTotal, initialBills, isEnrollmentFee, monthPeriod, PAYMENT_LABELS,
  previewBills, previewClasses, previewMonth, type Bill, type PaymentMethod,
} from "../../features/tuition/tuition-preview";
import "./tuition.css";

const tabs = [{ id: "bills", label: "Bills" }, { id: "payments", label: "Payment history" }, { id: "prepaid", label: "Prepaid sessions" }];
const classOptions = previewClasses.map(({ id, name }) => ({ value: id, label: name }));
const studentOptions = (names: string[]) => names.map((name) => ({ value: name, label: name }));
const classNameFor = (id: string) => previewClasses.find((entry) => entry.id === id)?.name ?? "";
const dateLabel = (day: string) => formatDMY(parseISO(day));
const periodLabel = (bill: Bill) => `${dateLabel(bill.startsOn)} – ${dateLabel(bill.endsOn)}`;

// Use the same fee table pattern as the student portal with tutor-only actions outside it.
function BillBreakdown({ bill, draft = false }: { bill: Bill; draft?: boolean }) {
  const status = billStatus(bill);
  return (
    <section className="pw-fee">
      <header className="pw-fee__head">
        <div>
          <h3 className="pw-fee__title">{bill.student}</h3>
          <p className="pw-fee__month">{classNameFor(bill.classId)} · {periodLabel(bill)}</p>
        </div>
        {!draft && (status === "void" ? <Badge tone="neutral">Void</Badge> : <StatusBadge status={status} />)}
      </header>
      <div className="pw-fee__scroll">
        <table className="pw-table">
          <caption className="pw-visually-hidden">Fee breakdown for {bill.student}</caption>
          <thead>
            <tr>
              <th scope="col">Item</th>
              <th scope="col">Date</th>
              <th scope="col" className="pw-table__num">Qty</th>
              <th scope="col" className="pw-table__num">Unit price</th>
              <th scope="col" className="pw-table__num">Amount</th>
            </tr>
          </thead>
          <tbody>
            {bill.items.map((item) => (
              <tr key={item.id}>
                <td>{item.description}</td>
                <td>{dateLabel(item.date)}</td>
                <td className="pw-table__num">{item.quantity}</td>
                <td className="pw-table__num">{formatVND(item.unitAmount)}</td>
                <td className="pw-table__num">{formatVND(item.amount)}</td>
              </tr>
            ))}
            {bill.adjustment && (
              <tr><td colSpan={4}>{bill.adjustment.description}</td><td className="pw-table__num">{formatVND(bill.adjustment.amount)}</td></tr>
            )}
          </tbody>
          <tfoot>
            <tr><th scope="row" colSpan={4}>Total</th><td className="pw-table__num">{formatVND(billTotal(bill))}</td></tr>
            {!draft && status !== "void" && (
              <tr className="pw-table__due"><th scope="row" colSpan={4}>Balance due</th><td className="pw-table__num">{formatVND(bill.payment ? 0 : billTotal(bill))}</td></tr>
            )}
          </tfoot>
        </table>
      </div>
    </section>
  );
}

function GenerateDialog({ bills, onClose, onIssue }: { bills: Bill[]; onClose: () => void; onIssue: (bills: Bill[]) => void }) {
  const [classId, setClassId] = useState(previewClasses[0].id);
  const [student, setStudent] = useState("");
  const [month, setMonth] = useState(previewMonth);
  const [startsOn, setStartsOn] = useState(monthPeriod(previewMonth)[0]);
  const [endsOn, setEndsOn] = useState(monthPeriod(previewMonth)[1]);
  const [drafts, setDrafts] = useState<Bill[] | null>(null);
  const [adjustments, setAdjustments] = useState<Record<string, { amount: string; description: string }>>({});
  const cls = previewClasses.find((entry) => entry.id === classId)!;
  const monthly = cls.tuitionPolicy === "FIXED_MONTHLY";
  const enrollmentFee = isEnrollmentFee(cls.tuitionPolicy);
  const reviewed = (drafts ?? []).map((bill) => {
    const adjustment = adjustments[bill.id];
    if (!adjustment?.amount || Number(adjustment.amount) === 0) return bill;
    return { ...bill, adjustment: { amount: Number(adjustment.amount), description: adjustment.description.trim() } };
  });
  const invalid = reviewed.some((bill) => bill.adjustment && (
    !bill.adjustment.description || !Number.isSafeInteger(bill.adjustment.amount) || !Number.isSafeInteger(billTotal(bill)) || billTotal(bill) < 0
  ));
  const eligible = reviewed.filter((bill) => billTotal(bill) > 0);

  function handlePreview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const period = monthly ? monthPeriod(month) : enrollmentFee ? monthPeriod(previewMonth) : [startsOn, endsOn];
    setAdjustments({});
    setDrafts(previewBills(classId, student, period[0], period[1], bills));
  }

  return (
    <Dialog open size="lg" title={drafts ? "Review bills" : "Generate bills"} onClose={onClose}
      footer={drafts ? (
        <>
          <Button variant="secondary" onClick={() => setDrafts(null)}>Back</Button>
          <Button disabled={invalid || eligible.length === 0} onClick={() => onIssue(eligible)}>Issue {eligible.length === 1 ? "bill" : "bills"}</Button>
        </>
      ) : (
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="tuition-preview-form">Preview charges</Button>
        </>
      )}>
      {!drafts ? (
        <form id="tuition-preview-form" className="tuition-fields" onSubmit={handlePreview}>
          <Select label="Class" options={classOptions} value={classId} onChange={(event) => {
            setClassId(event.target.value);
            setStudent("");
          }} />
          <Select label="Student" options={[{ value: "", label: "All enrolled students" }, ...studentOptions(cls.students)]} value={student} onChange={(event) => setStudent(event.target.value)} />
          <p className="tuition-field-wide tuition-muted">{TUITION_POLICY_LABELS[cls.tuitionPolicy]}</p>
          {monthly && <TextField label="Billing month" type="month" lang="en" required value={month} onChange={(event) => setMonth(event.target.value)} />}
          {!monthly && !enrollmentFee && (
            <>
              <TextField label="From" type="date" lang="en" required value={startsOn} max={endsOn} onChange={(event) => setStartsOn(event.target.value)} />
              <TextField label="To" type="date" lang="en" required value={endsOn} min={startsOn} onChange={(event) => setEndsOn(event.target.value)} />
            </>
          )}
        </form>
      ) : (
        <div className="tuition-stack">
          {!monthly && !enrollmentFee && (
            <Banner tone="warning" title="Attendance needs review">
              One demo lesson has unmarked attendance. <Link to="/tutor/attendance">Open Attendance</Link>
            </Banner>
          )}
          {reviewed.length === 0 && <EmptyState title="No eligible charges" body="Try another student, class or period." />}
          {reviewed.map((bill) => {
            const value = adjustments[bill.id] ?? { amount: "", description: "" };
            const change = (field: "amount" | "description", input: string) =>
              setAdjustments((current) => ({ ...current, [bill.id]: { ...value, [field]: input } }));
            return (
              <div key={bill.id} className="tuition-stack">
                <BillBreakdown bill={bill} draft />
                <div className="tuition-fields">
                  <TextField label={`Adjustment for ${bill.student} (VND)`} type="number" step="1" value={value.amount} onChange={(event) => change("amount", event.target.value)} />
                  <TextField label="Adjustment description" value={value.description} error={bill.adjustment && !bill.adjustment.description ? "Enter a reason for this adjustment." : undefined} onChange={(event) => change("description", event.target.value)} />
                </div>
                {billTotal(bill) < 0 && <Banner tone="danger" title="The total cannot be negative." />}
                {billTotal(bill) === 0 && <p className="tuition-muted">A bill will not be issued for a zero total.</p>}
              </div>
            );
          })}
        </div>
      )}
    </Dialog>
  );
}

function BillDialog({ bill, onClose, onSave }: { bill: Bill; onClose: () => void; onSave: (bill: Bill) => void }) {
  const [action, setAction] = useState<"detail" | "payment" | "void">("detail");
  const [method, setMethod] = useState<PaymentMethod>("CASH");
  const [paidOn, setPaidOn] = useState(toISO(new Date()));
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (billStatus(bill) !== "unpaid") return;
    if (action === "payment" && paidOn && paidOn <= toISO(new Date())) {
      onSave({ ...bill, payment: { method, paidOn, amount: billTotal(bill), note: note.trim() } });
    } else if (action === "void" && reason.trim()) {
      onSave({ ...bill, voidReason: reason.trim() });
    }
  }

  return (
    <Dialog open size="lg" title={{ detail: "Bill details", payment: "Record payment", void: "Void bill" }[action]} onClose={onClose}
      footer={action === "detail" ? (
        <>
          <Button variant="secondary" onClick={onClose}>Close</Button>
          {billStatus(bill) === "unpaid" && (
            <>
              <Button variant="danger" onClick={() => setAction("void")}>Void bill</Button>
              <Button onClick={() => setAction("payment")}>Record payment</Button>
            </>
          )}
        </>
      ) : (
        <>
          <Button variant="secondary" onClick={() => setAction("detail")}>Back</Button>
          <Button type="submit" form="tuition-bill-action" variant={action === "void" ? "danger" : undefined}
            disabled={action === "void" && !reason.trim()}>{action === "void" ? "Confirm void" : "Save payment"}</Button>
        </>
      )}>
      <div className="tuition-stack">
        <BillBreakdown bill={bill} />
        {bill.voidReason && <Banner tone="info" title="Bill voided">{bill.voidReason}</Banner>}
        {bill.payment && (
          <Banner tone="success" title={`Paid ${formatVND(bill.payment.amount)}`}>
            {dateLabel(bill.payment.paidOn)} · {PAYMENT_LABELS[bill.payment.method]}
            {bill.payment.note && <p>{bill.payment.note}</p>}
          </Banner>
        )}
        {action !== "detail" && (
          <form id="tuition-bill-action" className="tuition-fields" onSubmit={save}>
            {action === "void" ? (
              <TextField label="Reason for voiding" className="tuition-field-wide" multiline required value={reason} onChange={(event) => setReason(event.target.value)} />
            ) : (
              <>
                <Select label="Payment method" value={method} options={Object.entries(PAYMENT_LABELS).map(([value, label]) => ({ value, label }))} onChange={(event) => setMethod(event.target.value as PaymentMethod)} />
                <TextField label="Date received" type="date" lang="en" required max={toISO(new Date())} value={paidOn} onChange={(event) => setPaidOn(event.target.value)} />
                <TextField label="Full payment amount" readOnly value={formatVND(billTotal(bill))} />
                <TextField label="Note (optional)" value={note} onChange={(event) => setNote(event.target.value)} />
              </>
            )}
          </form>
        )}
      </div>
    </Dialog>
  );
}

export function TuitionPage() {
  const [bills, setBills] = useState(initialBills);
  const [tab, setTab] = useState("bills");
  const [classId, setClassId] = useState("");
  const [student, setStudent] = useState("");
  const [month, setMonth] = useState("");
  const [status, setStatus] = useState("");
  const [generating, setGenerating] = useState(false);
  const [selected, setSelected] = useState<string>();
  const [notice, setNotice] = useState("");
  const current = bills.find((bill) => bill.id === selected);
  const active = bills.filter((bill) => !bill.voidReason);
  const isHistory = tab === "payments";
  const students = [...new Set(bills.map((bill) => bill.student))].sort();
  const visible = bills.filter((bill) => {
    if ((classId && bill.classId !== classId) || (student && bill.student !== student)) return false;
    if (isHistory) return bill.payment && (!month || bill.payment.paidOn.startsWith(month));
    if (status && billStatus(bill) !== status) return false;
    if (!month) return true;
    const [first, last] = monthPeriod(month);
    return bill.startsOn <= last && bill.endsOn >= first;
  });

  function issue(drafts: Bill[]) {
    setBills((currentBills) => [
      ...drafts.map((bill) => ({ ...bill, id: crypto.randomUUID() })),
      ...currentBills,
    ]);
    setGenerating(false);
    setTab("bills");
    setClassId("");
    setStudent("");
    setMonth("");
    setStatus("");
    setNotice(`${drafts.length} demo ${drafts.length === 1 ? "bill" : "bills"} issued.`);
  }

  function save(updated: Bill) {
    setBills((currentBills) => currentBills.map((bill) =>
      bill.id === updated.id && billStatus(bill) === "unpaid" ? updated : bill,
    ));
    setSelected(undefined);
    setNotice(updated.payment ? "Demo payment recorded." : "Demo bill voided.");
  }

  return (
    <div className="tuition-stack">
      <PageHeader title="Tuition & Payments" description="Review tuition, issue bills, and record offline payments."
        actions={<Button icon="plus" onClick={() => setGenerating(true)}>Generate bills</Button>} />
      <Banner tone="info" title="Demo data">Changes on this page reset when you reload.</Banner>
      {notice && <Banner tone="success" title={notice} onDismiss={() => setNotice("")} />}
      <div className="tuition-stats">
        <StatCard label="Total billed" value={formatVND(active.reduce((sum, bill) => sum + billTotal(bill), 0))} />
        <StatCard label="Payments recorded" value={formatVND(active.reduce((sum, bill) => sum + (bill.payment?.amount ?? 0), 0))} />
        <StatCard label="Outstanding" value={formatVND(active.reduce((sum, bill) => sum + (bill.payment ? 0 : billTotal(bill)), 0))} tone="accent" />
      </div>
      <Tabs tabs={tabs} activeId={tab} onChange={setTab} idPrefix="tutor-tuition" aria-label="Tuition records" />
      <div hidden={tab !== "prepaid"}><PrepaidPreview /></div>
      {tab !== "prepaid" && <Card as="section" className="tuition-stack" role="tabpanel" id={`tutor-tuition-panel-${tab}`} aria-labelledby={`tutor-tuition-tab-${tab}`}>
        <div className="tuition-fields tuition-filters">
          <Select label="Class" options={[{ value: "", label: "All classes" }, ...classOptions]} value={classId} onChange={(event) => setClassId(event.target.value)} />
          <Select label="Student" options={[{ value: "", label: "All students" }, ...studentOptions(students)]} value={student} onChange={(event) => setStudent(event.target.value)} />
          <TextField label={isHistory ? "Payment month" : "Billing month"} type="month" lang="en" value={month} onChange={(event) => setMonth(event.target.value)} />
          {!isHistory && <Select label="Status" value={status} options={[
            { value: "", label: "All statuses" }, { value: "unpaid", label: "Unpaid" }, { value: "paid", label: "Paid" }, { value: "void", label: "Void" },
          ]} onChange={(event) => setStatus(event.target.value)} />}
        </div>
        <Table rowKey="id" rows={visible} caption={isHistory ? "Payment history" : "Tuition bills"}
          empty={<EmptyState title={isHistory ? "No matching payments" : "No matching bills"} body="Try changing the filters." />}
          columns={[
            { key: "student", header: "Student", strong: true },
            { key: "class", header: "Class", render: (bill) => classNameFor(bill.classId) },
            { key: "date", header: isHistory ? "Date received" : "Billing period", render: (bill) => isHistory && bill.payment ? dateLabel(bill.payment.paidOn) : periodLabel(bill) },
            { key: "state", header: isHistory ? "Method" : "Status", render: (bill) => {
              if (isHistory && bill.payment) return PAYMENT_LABELS[bill.payment.method];
              const state = billStatus(bill);
              return state === "void" ? <Badge tone="neutral">Void</Badge> : <StatusBadge status={state} />;
            } },
            { key: "total", header: "Amount", align: "right", render: (bill) => formatVND(isHistory ? bill.payment?.amount ?? 0 : billTotal(bill)) },
            ...(isHistory ? [{ key: "note", header: "Note", render: (bill: Bill) => bill.payment?.note || "—" }] : []),
          ]}
          rowActions={(bill) => <Button size="sm" variant="secondary" onClick={() => setSelected(bill.id)} aria-label={`View bill for ${bill.student}`}>View</Button>} />
      </Card>}
      {generating && <GenerateDialog bills={bills} onClose={() => setGenerating(false)} onIssue={issue} />}
      {current && <BillDialog key={current.id} bill={current} onClose={() => setSelected(undefined)} onSave={save} />}
    </div>
  );
}
