import { toISO } from "../../lib/date";
import type { TuitionPolicy } from "../../services/class-service";

export type PaymentMethod = "CASH" | "BANK_TRANSFER";

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  CASH: "Cash",
  BANK_TRANSFER: "Bank transfer",
};

export type Charge = {
  id: string;
  description: string;
  date: string;
  quantity: number;
  unitAmount: number;
  amount: number;
};

export type Adjustment = { amount: number; description: string };
type Payment = { paidOn: string; method: PaymentMethod; amount: number; note: string };

export type Bill = {
  id: string;
  student: string;
  classId: string;
  startsOn: string;
  endsOn: string;
  items: Charge[];
  adjustment?: Adjustment;
  payment?: Payment;
  voidReason?: string;
};

export const previewClasses: { id: string; name: string; tuitionPolicy: TuitionPolicy; students: string[] }[] = [
  { id: "math", name: "Mathematics 9", tuitionPolicy: "FIXED_MONTHLY", students: ["Nguyễn Minh An", "Trần Gia Bình"] },
  { id: "english", name: "English 1-on-1", tuitionPolicy: "PER_SESSION", students: ["Lê Khánh Linh"] },
  { id: "course", name: "Web Development", tuitionPolicy: "FIXED_COURSE_FEE", students: ["Nguyễn Minh An"] },
  { id: "workshop", name: "Speaking Workshop", tuitionPolicy: "ONE_TIME_WORKSHOP_FEE", students: ["Trần Gia Bình"] },
];

export const previewMonth = toISO(new Date()).slice(0, 7);

export function monthPeriod(month: string): [string, string] {
  const [year, number] = month.split("-").map(Number);
  return [`${month}-01`, toISO(new Date(year, number, 0))];
}

export function billTotal(bill: Bill): number {
  return bill.items.reduce((sum, item) => sum + item.amount, 0) + (bill.adjustment?.amount ?? 0);
}

export function billStatus(bill: Bill): "void" | "paid" | "unpaid" {
  if (bill.voidReason) return "void";
  return bill.payment ? "paid" : "unpaid";
}

export function isEnrollmentFee(policy: TuitionPolicy) {
  return policy === "FIXED_COURSE_FEE" || policy === "ONE_TIME_WORKSHOP_FEE";
}

const [sampleStart, sampleEnd] = monthPeriod(previewMonth);

/** Demo fixtures for the UI. Pricing and eligibility will come from the billing API. */
export function previewBills(classId: string, student: string, startsOn: string, endsOn: string, existing: Bill[]) {
  const cls = previewClasses.find((entry) => entry.id === classId);
  if (!cls) return [];
  return cls.students.filter((name) => !student || name === student).flatMap((name) => {
    const sampleSession = `${previewMonth}-05`;
    const isMonthly = cls.tuitionPolicy === "FIXED_MONTHLY";
    const enrollmentFee = isEnrollmentFee(cls.tuitionPolicy);
    if (!isMonthly && !enrollmentFee && (sampleSession < startsOn || sampleSession > endsOn)) return [];
    const date = enrollmentFee ? sampleStart : isMonthly ? startsOn : sampleSession;
    const reference = enrollmentFee ? "enrollment" : date;
    const sourceId = `${classId}:${name}:${reference}`;
    if (existing.some((bill) => !bill.voidReason && bill.items.some((item) => item.id === sourceId))) return [];
    const amount = { math: 800000, english: 200000, course: 2000000, workshop: 350000 }[cls.id] ?? 0;
    const description = enrollmentFee ? "Enrollment fee" : isMonthly ? "Monthly tuition" : "Completed lesson · Present";
    return [{
      id: sourceId, classId, student: name, startsOn, endsOn,
      items: [{ id: sourceId, description, date, quantity: 1, unitAmount: amount, amount }],
    } satisfies Bill];
  });
}

const previousMonth = toISO(new Date(Number(previewMonth.slice(0, 4)), Number(previewMonth.slice(5)) - 2, 1)).slice(0, 7);
const [previousStart, previousEnd] = monthPeriod(previousMonth);
const [monthlyExample] = previewBills("math", previewClasses[0].students[0], sampleStart, sampleEnd, []);
const [paidExample] = previewBills("math", previewClasses[0].students[1], previousStart, previousEnd, []);

export const initialBills: Bill[] = [
  { ...monthlyExample, id: "preview-unpaid", adjustment: { amount: -50000, description: "Sibling discount" } },
  { ...paidExample, id: "preview-paid", payment: { paidOn: sampleStart, method: "BANK_TRANSFER", amount: 800000, note: "" } },
];
