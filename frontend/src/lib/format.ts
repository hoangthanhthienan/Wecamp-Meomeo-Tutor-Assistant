export function formatVND(amount: number): string {
  return `${Math.round(Number(amount) || 0).toLocaleString("vi-VN")} ₫`;
}
