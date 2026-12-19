import { useEffect, useState, type FormEvent } from "react";

import { Banner, Button, Dialog, TextField } from "../../components/ui";
import { formatDMY } from "../../lib/date";
import {
  createInvitation,
  getInvitationStatus,
  invitationUrl,
  sendInvitationEmail,
  type Invitation,
} from "./invitation-service";
import type { Student } from "./student-service";

type InviteDialogProps = {
  student: Student;
  /** Names of the classes the student is enrolled in; the link covers all of them. */
  classNames: string[];
  onBack: () => void;
  onClose: () => void;
};

export function InviteDialog({ student, classNames, onBack, onClose }: InviteDialogProps) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [linked, setLinked] = useState(false);
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [correction, setCorrection] = useState<Invitation | null>(null);
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle");
  const [emailing, setEmailing] = useState(false);
  const [emailFailed, setEmailFailed] = useState(false);

  useEffect(() => {
    getInvitationStatus(student.id)
      .then((result) => {
        setLinked(result.linked);
        setInvitation(result.pending);
        setCorrection(result.correction);
        const previous = result.pending ?? result.correction;
        if (previous) setEmail(previous.recipientEmail);
        setStatus("ready");
      })
      .catch(() => setStatus("error"));
  }, [student.id]);

  async function create(event?: FormEvent) {
    event?.preventDefault();
    if (saving) return;

    const recipientEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail) || recipientEmail.length > 254) {
      setEmailError("Enter a valid email, e.g. name@example.com.");
      return;
    }

    setSaving(true);
    setSaveFailed(false);
    setCopy("idle");
    try {
      const created = await createInvitation({
        studentId: student.id,
        studentName: student.fullName,
        classNames,
        recipientEmail,
      });
      setInvitation(created);
      setCorrection(null);
    } catch {
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  }

  async function emailLink(token: string) {
    if (emailing) return;
    setEmailing(true);
    setEmailFailed(false);
    try {
      setInvitation(await sendInvitationEmail(token));
    } catch {
      setEmailFailed(true);
    } finally {
      setEmailing(false);
    }
  }

  async function copyLink(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      setCopy("copied");
    } catch {
      setCopy("failed");
    }
  }

  const link = invitation ? invitationUrl(invitation) : "";

  return (
    <Dialog
      open
      title={`Invite ${student.fullName}`}
      description={`${student.fullName} can use the link to connect their account and see ${
        classNames.length === 1 ? "this class" : `all ${classNames.length} classes`
      }: ${classNames.join(", ")}.`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onBack}>
            Back
          </Button>
          {status === "ready" && !linked && !invitation && (
            <Button type="submit" form="invite-form" loading={saving}>
              {correction ? "Send a new link" : "Create invite link"}
            </Button>
          )}
          {status === "ready" && !linked && invitation && (
            <>
              <Button
                variant="secondary"
                icon={invitation.emailedAt ? "check" : undefined}
                loading={emailing}
                onClick={() => emailLink(invitation.token)}
              >
                {invitation.emailedAt ? "Email sent. Send again" : "Send by email"}
              </Button>
              <Button icon={copy === "copied" ? "check" : undefined} onClick={() => copyLink(link)}>
                {copy === "copied" ? "Copied" : "Copy link"}
              </Button>
            </>
          )}
        </>
      }
    >
      <div style={{ display: "grid", gap: "var(--space-4)" }}>
        {status === "loading" && <p>Loading…</p>}

        {status === "error" && (
          <Banner tone="danger" title="Could not load the invitation">
            Go back and try again.
          </Banner>
        )}

        {saveFailed && (
          <Banner tone="danger" title="Could not create the link">
            Try again in a moment.
          </Banner>
        )}

        {emailFailed && (
          <Banner tone="danger" title="Could not send the email">
            Try again, or copy the link and send it yourself.
          </Banner>
        )}

        {status === "ready" && linked && (
          <Banner tone="success" title="Already linked">
            {student.fullName} has already connected an account. No invitation is needed.
          </Banner>
        )}

        {status === "ready" && !linked && !invitation && correction && (
          <Banner tone="warning" title="The student asked for a correction">
            “{correction.correctionNote}” Fix the details, then create a new link. The old link no
            longer works.
          </Banner>
        )}

        {status === "ready" && !linked && !invitation && (
          <form id="invite-form" noValidate onSubmit={create}>
            <TextField
              label="Recipient email *"
              hint="The student's email address."
              type="email"
              value={email}
              error={emailError}
              onChange={(event) => {
                setEmail(event.target.value);
                setEmailError(undefined);
              }}
            />
          </form>
        )}

        {status === "ready" && !linked && invitation && (
          <>
            <TextField
              label="Invite link"
              readOnly
              value={link}
              hint={`For ${invitation.recipientEmail}${
                invitation.emailedAt ? ` (emailed ${formatDMY(new Date(invitation.emailedAt))})` : ""
              }. Expires on ${formatDMY(new Date(invitation.expiresAt))}.`}
              onFocus={(event) => event.target.select()}
            />
            {copy === "failed" && (
              <Banner tone="warning">Couldn't copy automatically. Select the link and copy it.</Banner>
            )}
            <div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setInvitation(null);
                  setCopy("idle");
                }}
              >
                Replace with a new link
              </Button>
            </div>
          </>
        )}
      </div>
    </Dialog>
  );
}
