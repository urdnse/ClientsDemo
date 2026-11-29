"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export function NavigationProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [navigating, setNavigating] = useState(false);

  // Complete progress bar whenever route change completes
  useEffect(() => {
    setNavigating(false);
  }, [pathname, searchParams]);

  // Listen for clicks on internal links to show instant feedback (0ms latency feedback)
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest("a");
      if (!target) return;
      const href = target.getAttribute("href");
      if (!href) return;

      // Ignore external links, anchors, or new tabs
      if (
        href.startsWith("http") ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        target.target === "_blank" ||
        e.ctrlKey ||
        e.metaKey
      ) {
        return;
      }

      // If it's the exact same path and query, no need to show loading
      const currentUrl = window.location.pathname + window.location.search;
      if (href === currentUrl) return;

      setNavigating(true);
    };

    document.addEventListener("click", handleClick, { capture: true });
    return () => document.removeEventListener("click", handleClick, { capture: true });
  }, []);

  if (!navigating) return null;

  return (
    <div
      role="progressbar"
      aria-label="Page navigation in progress"
      className="fixed top-0 left-0 right-0 z-[100] h-[3px] pointer-events-none overflow-hidden"
    >
      <div className="h-full bg-gradient-to-r from-secondary via-primary to-secondary animate-pulse w-full shadow-[0_0_8px_rgba(198,166,107,0.8)]" />
    </div>
  );
}
