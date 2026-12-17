import { Link } from "react-router-dom";

import logoUrl from "../../assets/meodesk-logo-round-yellow.svg";
import { BrandName } from "./brand-name";

type BrandProps = {
  to?: string;
};

export function Brand({ to = "/" }: BrandProps) {
  return (
    <Link to={to} className="brand">
      <img src={logoUrl} alt="" width={36} height={36} />
      <BrandName className="brand__name" />
    </Link>
  );
}
