"use client";

import { type QueryKey, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

/** Base of the dashboard's change hooks: runs, refreshes the lists it touches, and says what happened. */
export function useAction<V, R>(mutationFn: (value: V) => Promise<R>, keys: QueryKey[], message: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      toast.success(message);
      await Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey })));
    },
    onError: (error) => void toast.error(error.message),
  });
}
