import logoUrl from "../../assets/meodesk-logo-round-yellow.svg";
import { BrandName } from "../layout/brand-name";
import { Icon } from "../ui/icon";
import { StatusBadge } from "../ui/status-badge";
import "./auth-showcase.css";

type Mode = "register" | "sign-in";

const COPY: Record<Mode, { eyebrow: string; title: string; accent: string; points: string[] }> = {
  register: {
    eyebrow: "Join MeoDesk",
    title: "Your tutoring desk,",
    accent: "ready in a minute.",
    points: ["Classes and students in one place", "Attendance in two taps", "Fees that add themselves up"],
  },
  "sign-in": {
    eyebrow: "Welcome back",
    title: "Your students",
    accent: "are waiting.",
    points: ["See today's lessons at a glance", "Pick up attendance where you left off", "Check who has paid"],
  },
};

/** The decorative half of the sign-in and register pages. Hidden on small screens. */
export function AuthShowcase({ mode }: { mode: Mode }) {
  const copy = COPY[mode];

  return (
    <aside className="auth-showcase" aria-hidden="true">
      <div className="auth-showcase__brand">
        <img src={logoUrl} alt="" width={40} height={40} />
        <BrandName className="brand__name" />
      </div>

      <div className="auth-showcase__copy">
        <p className="auth-showcase__eyebrow">{copy.eyebrow}</p>
        <h2 className="auth-showcase__title">
          {copy.title} <em>{copy.accent}</em>
        </h2>
        <ul className="auth-showcase__points">
          {copy.points.map((point) => (
            <li key={point}>
              <Icon name="check-circle" size={20} />
              {point}
            </li>
          ))}
        </ul>
      </div>

      <div className="auth-showcase__cards">
        <div className="auth-showcase__card auth-showcase__card--lesson">
          <span className="auth-showcase__time pw-num">16:00</span>
          <span>
            <strong>Math 9</strong>
            <small>Minh Anh</small>
          </span>
          <StatusBadge status="present" />
        </div>
        <div className="auth-showcase__card auth-showcase__card--fee">
          <Icon name="wallet" size={20} />
          <span>
            <strong>December fee</strong>
            <small className="pw-num">2.400.000 ₫</small>
          </span>
          <StatusBadge status="paid" />
        </div>
      </div>

      <img className="auth-showcase__mascot" src={logoUrl} alt="" width={120} height={120} />

    </aside>
  );
}
