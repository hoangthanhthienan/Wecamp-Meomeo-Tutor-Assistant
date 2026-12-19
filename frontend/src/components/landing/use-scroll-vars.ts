import { useEffect, type RefObject } from "react";

/**
 * Writes the scroll position to CSS variables on `root` so styles can react to it:
 * `--sy` (pixels scrolled) and `--progress` (0 to 1 down the page).
 * It touches the DOM directly, so scrolling never re-renders React.
 */
export function useScrollVars(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const node = root.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      node.style.setProperty("--sy", String(Math.round(window.scrollY)));
      node.style.setProperty("--progress", String(max > 0 ? Math.min(1, window.scrollY / max) : 0));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [root]);
}
