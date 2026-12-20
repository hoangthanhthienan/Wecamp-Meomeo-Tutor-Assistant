import logoUrl from "../../assets/meodesk-logo-round-yellow.svg";

/** A ruled note: a square of paper with three lines of "writing". */
function Note({ x, y, turn, fill }: { x: number; y: number; turn: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <rect width="118" height="112" fill={fill} />
      <path d="M22 34h72M22 58h72M22 82h72" stroke="var(--on-accent)" strokeWidth="2.5" />
    </g>
  );
}

function Pen({ x, y, turn }: { x: number; y: number; turn: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <rect x="5" y="6" width="232" height="24" rx="4" fill="var(--on-accent)" opacity="0.25" />
      <rect width="168" height="24" rx="4" fill="var(--pop-mint)" />
      <rect x="166" width="70" height="24" rx="4" fill="var(--accent)" />
      <path d="M160 -2V-13h62" fill="none" stroke="var(--on-accent)" strokeWidth="2.5" />
    </g>
  );
}

/** A tutor's desk seen from above, with the logo as a sticker and hashtag labels. */
export function HeroArt() {
  return (
    <div className="desk" aria-hidden="true">
      <svg className="desk__scene" viewBox="0 -45 800 645" focusable="false">
        {/* Loose sheets under the folder */}
        <path d="M118 84 392 40l12 370-286 8z" fill="var(--pop-pink)" />
        <path d="M52 64 332 2l82 358-268 66z" fill="#fff" />

        {/* Folder */}
        <g transform="translate(0 100) rotate(-27)">
          <rect x="30" y="14" width="300" height="382" rx="10" fill="var(--pop-peach)" />
          <path
            d="M0 12Q0 0 12 0H262Q276 0 276 14V76L258 96V384Q258 396 246 396H12Q0 396 0 384Z"
            fill="var(--accent-strong)"
          />
          <rect x="88" y="150" width="98" height="56" fill="var(--pop-green)" />
          <g transform="translate(62 196) rotate(-3)">
            <rect width="94" height="56" fill="var(--pop-yellow)" />
            <path d="M18 22h58M18 36h58" stroke="var(--on-accent)" strokeWidth="2.5" />
          </g>
        </g>

        <Note x={512} y={18} turn={37} fill="#fff" />
        <Note x={438} y={62} turn={10} fill="var(--pop-pink)" />
        <Pen x={146} y={103} turn={20} />

        {/* Plant */}
        <circle cx="636" cy="270" r="103" fill="var(--on-accent)" opacity="0.18" />
        <circle cx="650" cy="247" r="98" fill="var(--pop-yellow)" />
        <circle cx="650" cy="247" r="76" fill="var(--pop-peach)" />
        <g fill="var(--pop-green)">
          <path d="M650 246C622 186 642 152 696 138C708 192 694 228 650 246Z" />
          <path d="M650 246C622 290 582 306 536 292C562 244 600 226 650 246Z" />
          <path d="M650 246C702 250 728 280 732 332C680 328 652 300 650 246Z" />
        </g>
        <g fill="var(--pop-mint)">
          <path d="M650 248C620 240 610 222 612 200C640 206 652 222 650 248Z" />
          <path d="M650 248C672 224 692 224 710 246C690 262 668 264 650 248Z" />
          <path d="M650 248C656 278 646 294 622 302C618 274 628 256 650 248Z" />
        </g>

        <g transform="translate(355 434) rotate(-30)">
          <rect x="6" y="6" width="112" height="108" fill="var(--on-accent)" opacity="0.25" />
          <rect width="112" height="108" fill="var(--pop-pink)" />
        </g>
        <Note x={320} y={431} turn={33} fill="var(--pop-yellow)" />
        <Note x={92} y={500} turn={-10} fill="#fff" />
        <Pen x={531} y={228} turn={114} />

        {/* Pencil */}
        <g transform="translate(690 378) rotate(127)">
          <rect width="176" height="24" rx="10" fill="var(--pop-peach)" />
          <path d="M8 12h160" stroke="var(--on-accent)" strokeWidth="2.5" />
          <path d="M176 0l34 12-34 12z" fill="var(--pop-pink)" />
          <path d="M198 8l12 4-12 4z" fill="var(--on-accent)" />
        </g>
      </svg>
      <img className="desk__sticker" src={logoUrl} alt="" width={160} height={160} />
      <span className="landing-chip landing-chip--pink desk__tag desk__tag--a">#Classes</span>
      <span className="landing-chip landing-chip--yellow desk__tag desk__tag--b">#Schedule</span>
      <span className="landing-chip landing-chip--lavender desk__tag desk__tag--c">#Attendance</span>
      <span className="landing-chip landing-chip--mint desk__tag desk__tag--d">#Tuition</span>
    </div>
  );
}
