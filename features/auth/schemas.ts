import { z } from "zod";
import { email, name, optionalPhone } from "@/lib/schemas";

const password = z.string().min(8, "Use at least 8 characters").max(128, "Use up to 128 characters");
const currentPassword = z.string().min(1, "Enter your password");

export const signInSchema = z.object({ email, password: currentPassword });
/** Only an email is needed to sign in or to open an account. */
export const emailSchema = z.object({ email });
export const codeSchema = z.object({ code: z.string().trim().regex(/^\d{6}$/, "Enter the 6 numbers from the email") });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ newPassword: password });
export const newPasswordSchema = z.object({ newPassword: password });
export const profileSchema = z.object({ name, phone: optionalPhone });
export const passwordSchema = z
  .object({ currentPassword, newPassword: password })
  .refine((p) => p.newPassword !== p.currentPassword, { path: ["newPassword"], message: "Choose a password you are not using now" });
