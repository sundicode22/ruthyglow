"use client";

import { useIsMutating, useMutation } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { queryKeys } from "@/lib/query-keys";
import { photoProblem, uploadPhoto } from "../api/uploads.api";

/** `progress` is null while the photo waits for its turn. */
export type Upload = { id: string; file: File; preview: string; progress: number | null; error: string | null };
type Options = { value: string[]; onChange: (value: string[]) => void; max: number };

/** True while a photo is on its way, so a form is not saved without it. */
export const useUploading = () => useIsMutating({ mutationKey: queryKeys.photoUpload }) > 0;

/** Checks, queues and sends photos, and puts their addresses in `value` as they arrive. */
export function usePhotoUploads({ value, onChange, max }: Options) {
  const id = useId();
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [said, setSaid] = useState("");
  const many = max > 1;
  const free = many ? max - value.length - uploads.length : 1;

  // An upload can finish long after it started, so it reads the newest photos and handler from here.
  const latest = useRef({ value, onChange });
  useEffect(() => { latest.current = { value, onChange }; });
  const running = useRef(new Map<string, { stop: AbortController; preview: string }>());
  useEffect(() => {
    const all = running.current;
    return () => { for (const { stop, preview } of all.values()) { stop.abort(); URL.revokeObjectURL(preview); } all.clear(); };
  }, []);

  const patch = (key: string, change: Partial<Upload>) => setUploads((list) => list.map((u) => (u.id === key ? { ...u, ...change } : u)));
  const drop = (key: string) => {
    const entry = running.current.get(key);
    if (entry) { entry.stop.abort(); URL.revokeObjectURL(entry.preview); running.current.delete(key); }
    setUploads((list) => list.filter((u) => u.id !== key));
  };

  const upload = useMutation({
    mutationKey: queryKeys.photoUpload,
    networkMode: "always",
    scope: { id }, // One at a time, so photos keep the order they were chosen in.
    mutationFn: async ({ key, file, signal }: { key: string; file: File; signal: AbortSignal }) => {
      signal.throwIfAborted();
      patch(key, { progress: 0 });
      return uploadPhoto(file, { signal, onProgress: (progress) => patch(key, { progress }) });
    },
    onSuccess: (url, { key, file, signal }) => {
      if (signal.aborted) return;
      const next = many ? [...latest.current.value, url] : [url];
      latest.current.value = next;
      latest.current.onChange(next);
      setSaid(`${file.name} uploaded`);
      drop(key);
    },
    onError: (error, { key, file, signal }) => {
      if (signal.aborted) return;
      patch(key, { error: error.message, progress: null });
      setSaid(`${file.name}: ${error.message}`);
    },
  });

  const start = (key: string, file: File, preview: string) => {
    const stop = new AbortController();
    running.current.set(key, { stop, preview });
    upload.mutate({ key, file, signal: stop.signal });
  };
  const retry = ({ id: key, file, preview }: Upload) => { patch(key, { error: null, progress: null }); start(key, file, preview); };

  const add = (files: File[]) => {
    if (!files.length) return;
    const good = files.filter((file) => {
      const problem = photoProblem(file);
      if (problem) toast.error(`${file.name}: ${problem}`);
      return !problem;
    });
    if (good.length > free) toast.error(many ? `You can add up to ${max} photos` : "Only one photo fits here, so the first one is used");
    if (!many && good.length) uploads.forEach((u) => drop(u.id));
    const fresh = good.slice(0, Math.max(0, free)).map((file) => ({ id: crypto.randomUUID(), file, preview: URL.createObjectURL(file), progress: null, error: null }));
    setUploads((list) => [...list, ...fresh]);
    fresh.forEach((u) => start(u.id, u.file, u.preview));
  };

  return { uploads, free, add, retry, drop, /** The latest result, for screen readers. */ said };
}
