import { Card } from "../src/components/ui/card";
import { BrandName } from "../src/components/layout/brand-name";
import { theme } from "./theme";

type AuthEmailProps = {
  title: string;
  description: string;
  action: string;
  href: string;
  notice: string;
  eyebrow: string;
  next: string;
};

export function AuthEmail({ title, description, action, href, notice, eyebrow, next }: AuthEmailProps) {
  return <html lang="en">
    <head><meta charSet="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><meta name="color-scheme" content="light" /><title>{title}</title>
      <style>{"@media only screen and (max-width: 600px) { .email-outer { padding: 24px 12px !important; } .email-content { padding: 28px 22px !important; } .email-title { font-size: 30px !important; } }"}</style>
    </head>
    <body style={{ margin: 0, padding: 0, background: theme.paper, color: theme.ink, fontFamily: "Urbanist,Arial,Helvetica,sans-serif" }}>
      <div style={{ display: "none", maxHeight: 0, overflow: "hidden", fontSize: 1, lineHeight: "1px" }}>{description}</div>
      <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ background: theme.paper }}><tbody><tr><td className="email-outer" align="center" style={{ padding: "48px 16px" }}>
        <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ maxWidth: 560, borderSpacing: 0 }}><tbody>
          <tr><td align="center" style={{ padding: "0 0 28px", fontSize: 26, fontWeight: "bold", letterSpacing: "-1px", color: theme.ink }}>
            <span style={{ display: "inline-block", background: theme.yellow, color: theme.ink, borderRadius: 24, width: 44, height: 44, lineHeight: "44px", textAlign: "center", marginRight: 10, fontFamily: "Georgia,serif", fontStyle: "italic" }}>m</span><BrandName />
          </td></tr>
          <tr><Card as="td" padding="none" style={{ background: theme.surface, border: `1px solid ${theme.line}`, borderRadius: 24 }}>
            <table role="presentation" width="100%" cellPadding={0} cellSpacing={0}><tbody>
              <tr><td className="email-content" style={{ padding: "36px 36px 32px", background: theme.soft, borderRadius: "24px 24px 0 0" }}>
                <p style={{ margin: "0 0 24px", color: theme.accent, fontSize: 11, lineHeight: "18px", letterSpacing: 2, fontWeight: "bold" }}>{eyebrow}</p>
                <h1 className="email-title" style={{ margin: "0 0 16px", color: theme.ink, fontFamily: "Urbanist,Arial,Helvetica,sans-serif", fontWeight: 700, fontSize: 38, letterSpacing: "-1px", lineHeight: 1.15 }}>{title}</h1>
                <p style={{ margin: 0, fontSize: 16, lineHeight: 1.75, color: theme.muted }}>{description}</p>
              </td></tr>
              <tr><td className="email-content" style={{ padding: 36 }}>
                <table role="presentation" width="100%" cellPadding={0} cellSpacing={0}><tbody><tr><td align="center" style={{ background: theme.ink, borderRadius: 12 }}>
                  <a href={href} style={{ display: "block", padding: "18px 20px", border: `1px solid ${theme.ink}`, borderRadius: 12, color: theme.surface, textDecoration: "none", fontSize: 16, lineHeight: "22px", fontWeight: "bold" }}>{action} &rarr;</a>
                </td></tr></tbody></table>
                <p style={{ margin: "24px 0 8px", fontSize: 14, fontWeight: "bold", color: theme.ink }}>What happens next?</p>
                <p style={{ margin: "0 0 28px", fontSize: 14, lineHeight: 1.75, color: theme.muted }}>{next}</p>
                <table role="presentation" width="100%" cellPadding={0} cellSpacing={0}><tbody><tr><td style={{ padding: "16px 18px", borderLeft: `3px solid ${theme.accent}`, borderRadius: "0 10px 10px 0", background: theme.paper }}>
                  <p style={{ margin: "0 0 4px", fontSize: 13, lineHeight: "20px", fontWeight: "bold", color: theme.ink }}>Just for you</p>
                  <p style={{ margin: 0, fontSize: 13, lineHeight: 1.65, color: theme.muted }}>This link expires and can be used once. Keep it private. If it expires, you can request a new email in MeoDesk.</p>
                </td></tr></tbody></table>
                <p style={{ margin: "28px 0 8px", fontSize: 12, lineHeight: 1.7, color: theme.muted }}>Button not working? Copy this link into your browser:</p>
                <p style={{ margin: 0, fontSize: 12, lineHeight: 1.7, wordBreak: "break-all", overflowWrap: "anywhere" }}><a href={href} style={{ color: theme.accent, textDecoration: "underline" }}>{href}</a></p>
              </td></tr>
            </tbody></table>
          </Card></tr>
          <tr><td align="center" style={{ padding: "24px 20px 0", fontSize: 12, lineHeight: 1.8, color: theme.muted }}>{notice}
            <p style={{ margin: "24px 0 4px", color: theme.ink, fontSize: 14, fontWeight: "bold" }}><BrandName /></p>
            <p style={{ margin: 0 }}>More time for learning. A little less admin.</p>
          </td></tr>
        </tbody></table>
      </td></tr></tbody></table>
    </body>
  </html>;
}

export function ConfirmationEmail() {
  return <AuthEmail eyebrow="WELCOME TO YOUR LEARNING SPACE" title="Good things start here." description="A little less admin. A lot more possibility. Verify your email and make room for your next chapter with MeoDesk."
    next="Verify your email, then sign in to your account. Your teaching and learning space will be ready when you are."
    action="Confirm my email" href="{{ .ConfirmationURL }}" notice="If you did not create this account, you can safely ignore this email." />;
}

export function RecoveryEmail() {
  return <AuthEmail eyebrow="LET’S GET YOU BACK TO LEARNING" title="A fresh start, just for you." description="Forgot your password? It happens. We’ll help you get back to your lessons, your plans, and everything in between."
    next="Open the link and select Continue securely. Choose a new password, then sign in again. Refreshing the reset page won’t interrupt your progress."
    action="Reset my password" href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery" notice="If you did not request a password reset, ignore this email. Your password will stay the same." />;
}
