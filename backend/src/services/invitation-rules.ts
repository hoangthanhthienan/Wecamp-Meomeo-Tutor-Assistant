import { createHash, randomBytes } from "node:crypto";

export const INVITATION_VALID_DAYS = 7;
export const MAX_CORRECTION_NOTE = 500;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** What the person opening an invitation link should see. */
export type InvitationState =
  | "valid"
  | "not-found"
  | "expired"
  | "revoked"
  | "accepted"
  | "already-linked"
  | "account-conflict"
  | "email-mismatch"
  | "correction-requested";

/** The raw token only ever exists in the link; the database keeps its hash. */
export function createToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashToken(token) };
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function isValidEmail(value: string): boolean {
  return value.length <= 254 && EMAIL_PATTERN.test(value);
}

export function expiryFrom(now: Date): Date {
  return new Date(now.getTime() + INVITATION_VALID_DAYS * 24 * 60 * 60 * 1000);
}

export type InvitationFacts = {
  status: "PENDING" | "ACCEPTED" | "EXPIRED" | "REVOKED" | "CORRECTION_REQUESTED";
  expiresAt: Date;
  recipientEmail: string;
};

export type ViewerFacts = {
  email: string | null;
  /** The student profile is already linked to some account. */
  studentLinked: boolean;
  /** The viewer's account is already linked to a different profile of the same tutor. */
  accountLinkedElsewhere: boolean;
};

/** Order matters: a used or replaced link says so before anything about the viewer. */
export function invitationState(invitation: InvitationFacts, viewer: ViewerFacts, now: Date): InvitationState {
  if (invitation.status === "ACCEPTED") return "accepted";
  if (invitation.status === "REVOKED") return "revoked";
  if (invitation.status === "CORRECTION_REQUESTED") return "correction-requested";
  if (invitation.status === "EXPIRED" || invitation.expiresAt.getTime() <= now.getTime()) return "expired";
  if (viewer.studentLinked) return "already-linked";
  if (viewer.accountLinkedElsewhere) return "account-conflict";
  if (!viewer.email || viewer.email.trim().toLowerCase() !== invitation.recipientEmail.trim().toLowerCase()) {
    return "email-mismatch";
  }
  return "valid";
}

/** How the tutor sees the student's latest invitation. */
export type TutorInviteState = "none" | "pending" | "expired" | "correction-requested";

export function tutorInviteState(
  invitations: { status: InvitationFacts["status"]; expiresAt: Date }[],
  now: Date,
): TutorInviteState {
  // Replaced and accepted invitations do not change what the tutor has to do next.
  const open = invitations.filter((i) => i.status !== "REVOKED" && i.status !== "ACCEPTED");
  const latest = open.at(-1);
  if (!latest) return "none";
  if (latest.status === "CORRECTION_REQUESTED") return "correction-requested";
  return latest.status === "EXPIRED" || latest.expiresAt.getTime() <= now.getTime() ? "expired" : "pending";
}
