import { ApiError, http, type Json } from "@/lib/http";
import type { AuthOptions } from "../server/service";
import type { Session } from "@/server/auth";

export type SignIn = { email: string; password: string };

/** Paths under /auth are Better Auth's own. The session itself is an httpOnly cookie. */
export const authApi = {
  session: () => http.get<Json<Session> | null>("/auth/get-session"),
  signIn: (body: SignIn) => http.post<unknown>("/auth/sign-in/email", body),
  options: () => http.get<AuthOptions>("/account/options"),
  sendCode: (email: string) => http.post<unknown>("/account/code", { email }),
  /** Also opens the account when the email is new. */
  signInWithCode: (body: { email: string; otp: string }) =>
    http.post<unknown>("/auth/sign-in/email-otp", body).catch((error: unknown) => {
      if (!(error instanceof ApiError) || ![400, 403].includes(error.status)) throw error;
      throw new ApiError(error.status === 403 ? "Too many wrong tries. Ask for a new code." : "That code is not right, or it is too old. Check it, or ask for a new one.", error.status);
    }),
  /** Answers with Google's page to go to. */
  google: (next: string) => http.post<{ url: string }>("/auth/sign-in/social", { provider: "google", callbackURL: next, errorCallbackURL: `/sign-in?next=${encodeURIComponent(next)}` }),
  setPassword: (newPassword: string) => http.post<unknown>("/account/password", { newPassword }),
  signOut: () => http.post<unknown>("/auth/sign-out", {}),
  updateProfile: (body: { name: string; phone: string }) => http.post<unknown>("/auth/update-user", body),
  changePassword: (body: { currentPassword: string; newPassword: string }) => http.post<unknown>("/auth/change-password", { ...body, revokeOtherSessions: true }),
  requestReset: (email: string) => http.post<unknown>("/auth/request-password-reset", { email, redirectTo: "/reset-password" }),
  resetPassword: (body: { token: string; newPassword: string }) => http.post<unknown>("/auth/reset-password", body),
};
