"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { queryKeys } from "@/lib/query-keys";
import { authApi } from "../api/auth.api";

export const useSession = () => useQuery({ queryKey: queryKeys.session, queryFn: authApi.session });

/** Another person may be signed in now, so everything loaded for the last one is dropped before moving on. */
function useEnter() {
  const client = useQueryClient();
  const router = useRouter();
  return (next: string) => {
    client.clear();
    router.replace(next);
    router.refresh();
  };
}
export function useSignIn(next: string) {
  const enter = useEnter();
  return useMutation({ mutationFn: authApi.signIn, onSuccess: () => enter(next) });
}
export const useAuthOptions = () => useQuery({ queryKey: queryKeys.authOptions, queryFn: authApi.options, staleTime: Infinity });
export const useSendCode = () => useMutation({ mutationFn: authApi.sendCode });
export function useSignInWithCode(next: string) {
  const enter = useEnter();
  return useMutation({ mutationFn: authApi.signInWithCode, onSuccess: () => enter(next) });
}
export const useGoogle = (next: string) =>
  useMutation({ mutationFn: () => authApi.google(next), onSuccess: ({ url }) => window.location.assign(url), onError: (error) => void toast.error(error.message) });
export function useSignOut(next: string) {
  const enter = useEnter();
  return useMutation({ mutationFn: authApi.signOut, onSuccess: () => enter(next), onError: (error) => void toast.error(error.message) });
}

export const useRequestReset = () => useMutation({ mutationFn: authApi.requestReset });
export function useResetPassword() {
  const router = useRouter();
  return useMutation({ mutationFn: authApi.resetPassword, onSuccess: () => router.replace("/sign-in") });
}

export function useUpdateProfile() {
  const client = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: authApi.updateProfile,
    onSuccess: () => {
      toast.success("Details saved");
      void client.invalidateQueries({ queryKey: queryKeys.session });
      router.refresh();
    },
    onError: (error) => void toast.error(error.message),
  });
}
/** For people who signed up with a code or with Google. */
export function useSetPassword() {
  const router = useRouter();
  return useMutation({ mutationFn: authApi.setPassword, onSuccess: () => { toast.success("Password added"); router.refresh(); }, onError: (error) => void toast.error(error.message) });
}
export const useChangePassword = () =>
  useMutation({ mutationFn: authApi.changePassword, onSuccess: () => void toast.success("Password changed"), onError: (error) => void toast.error(error.message) });
