import type { IconName } from "./icon";

export type FeedbackTone = "info" | "success" | "warning" | "danger";

export const FEEDBACK_ICON: Record<FeedbackTone, IconName> = {
  info: "info",
  success: "check-circle",
  warning: "alert",
  danger: "alert",
};
