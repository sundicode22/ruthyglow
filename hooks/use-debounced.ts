"use client";

import { useEffect, useState } from "react";

/** The value once it has stopped changing for a moment, so a request is not sent for every letter. */
export function useDebounced<T>(value: T, wait = 250) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), wait);
    return () => clearTimeout(timer);
  }, [value, wait]);
  return settled;
}
