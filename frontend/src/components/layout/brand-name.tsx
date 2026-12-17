import { createElement, type HTMLAttributes } from "react";

/** The wordmark shared by the app and server-rendered Auth emails. */
export function BrandName(props: HTMLAttributes<HTMLSpanElement>) {
  return createElement("span", props, "MeoDesk");
}
