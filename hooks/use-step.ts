"use client";

import { useRef, useState } from "react";

/** Moves between steps and puts keyboard focus on the new step's title. */
export function useStep(initial = 0) {
  const [step, setStep] = useState(initial);
  const title = useRef<HTMLHeadingElement>(null);
  const go = (next: number) => {
    setStep(next);
    requestAnimationFrame(() => {
      title.current?.focus({ preventScroll: true });
      title.current?.closest("form")?.scrollIntoView({ block: "start" });
    });
  };
  return { step, go, title };
}
