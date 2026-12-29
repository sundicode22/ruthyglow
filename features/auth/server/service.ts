import { Notify } from "@/features/notifications/server/service";
import { auth, googleKeys } from "@/server/auth";
import { AppError } from "@/server/lib/errors";

/** While developing, codes are printed in the terminal, so they work without an email service. */
const printed = () => process.env.NODE_ENV === "development";

export type AuthOptions = { google: boolean; code: boolean };

export const AccountService = {
  options: (): AuthOptions => ({ google: googleKeys() !== null, code: printed() || Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM) }),

  async sendCode(email: string) {
    const code = await auth.api.createVerificationOTP({ body: { email, type: "sign-in" } });
    const sent = await Notify.signInCode(email, code);
    if (!sent && !printed()) throw new AppError("We could not send the email. Please try again in a moment.", 502);
    return { ok: true };
  },

  async hasPassword(headers: Headers) {
    return (await auth.api.listUserAccounts({ headers })).some((a) => a.providerId === "credential");
  },

  async addPassword(newPassword: string, headers: Headers) {
    if (await AccountService.hasPassword(headers)) throw new AppError("You already have a password. Change it with your current one.");
    await auth.api.setPassword({ body: { newPassword }, headers });
    return { ok: true };
  },
};
