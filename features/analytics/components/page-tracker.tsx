"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useTrackVisit } from "../hooks/use-analytics";

/** Records page visits for the dashboard. No cookies, nothing stored on the device. */
export function PageTracker() {
  const pathname = usePathname();
  const { mutate: track } = useTrackVisit();
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (last.current === pathname) return;
    const visit = { path: pathname, referrer: last.current === null ? document.referrer || null : null };
    last.current = pathname;
    track(visit);
  }, [pathname, track]);
  return null;
}
