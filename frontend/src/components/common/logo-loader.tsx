import logoUrl from "../../assets/meodesk-logo-round-yellow.svg";
import "./logo-loader.css";

type LogoLoaderProps = {
  message?: string;
  detail?: string;
  fullScreen?: boolean;
};

export function LogoLoader({
  message = "Getting your workspace ready...",
  detail,
  fullScreen = false,
}: LogoLoaderProps) {
  return (
    <div
      className={`logo-loader${fullScreen ? " logo-loader--screen" : ""}`}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <div className="logo-loader__art" aria-hidden="true">
        <span className="logo-loader__halo" />
        <img className="logo-loader__logo" src={logoUrl} alt="" width={112} height={112} />
        <span className="logo-loader__shadow" />
      </div>
      <div className="logo-loader__copy">
        <span className="logo-loader__brand">MeoDesk</span>
        <p className="logo-loader__message">{message}</p>
        {detail && <p className="logo-loader__detail">{detail}</p>}
      </div>
      <div className="logo-loader__dots" aria-hidden="true"><span /><span /><span /></div>
    </div>
  );
}
