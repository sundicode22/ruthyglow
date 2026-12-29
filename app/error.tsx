"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-start justify-center gap-6 p-6">
      <h1 className="text-4xl leading-tight tracking-tight">Something went wrong<span className="block text-soft">please try again</span></h1>
      <Button size="pill" onClick={reset}>Try again</Button>
    </main>
  );
}
