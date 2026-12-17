# Authentication emails

Edit `auth-email.tsx`, then run `npm run emails:build -w frontend` from the repository root.

The React templates reuse the app's `Card` and `BrandName` components. The renderer reads the app's light-theme color tokens from `src/styles/tokens.css` and emits literal inline styles for email clients. App CSS classes alone, router links, JavaScript and interactive form buttons do not work reliably in email, so the email CTA is an ordinary styled link.

The command type-checks the templates and renders `generated/confirmation.html` and `generated/recovery.html` using React's static HTML renderer. Generated files are committed for review and dashboard publishing; edit the React source instead of hand-editing HTML. The normal frontend build and tests regenerate them.

Paste confirmation HTML into Supabase Auth's **Confirm signup** template and recovery HTML into **Reset password**. Preserve the Supabase template variables. Generating HTML does not publish it or send email. See `docs/auth-email-password.md` in the repository root for SMTP and redirect setup.
