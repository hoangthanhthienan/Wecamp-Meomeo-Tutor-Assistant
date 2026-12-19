import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

import { cx } from "../../lib/cx";

type RevealProps = {
  as?: "div" | "li" | "p" | "h2" | "span" | "section" | "details";
  variant?: "up" | "left" | "right" | "pop";
  /** Delay in milliseconds, handy for staggering siblings. */
  delay?: number;
  className?: string;
  children?: ReactNode;
};

/** Fades its children in once they scroll into view. Honours prefers-reduced-motion in CSS. */
export function Reveal({ as = "div", variant = "up", delay = 0, className, children }: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      node.classList.add("is-in");
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          node.classList.add("is-in");
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const Tag = as;
  return (
    <Tag
      ref={ref as never}
      className={cx("reveal", `reveal--${variant}`, className)}
      style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}
    >
      {children}
    </Tag>
  );
}
