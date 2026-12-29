import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins";
import { db, schema } from "@/server/db";
import { countAttempt } from "@/server/lib/rate-limit";
import { Notify } from "@/features/notifications/server/service";

/** Google sign-in is offered once both keys are set. */
export const googleKeys = () => {
  const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = process.env;
  return clientId && clientSecret ? { clientId, clientSecret } : null;
};
const google = googleKeys();

export const auth = betterAuth({
  appName: "RuthyGlow",
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  user: {
    additionalFields: {
      // input: false means nobody can give themselves a role at sign-up.
      role: { type: "string", defaultValue: "customer", input: false },
      phone: { type: "string", required: false },
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await Notify.resetPassword(user.email, user.name, url);
    },
  },
  socialProviders: google ? { google: { ...google, prompt: "select_account" } } : {},
  hooks: {
    // New customers prove their email first, with a code or with Google, so nobody can open an account on someone
    // else's address. A password can be added afterwards. Calls from our own code, such as the seed, have no request.
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email" && ctx.request) throw new APIError("FORBIDDEN", { message: "Create your account with your email or with Google" });
    }),
  },
  // Better Auth's own limits (3 sign-in tries in 10 seconds, for example), counted in the database.
  rateLimit: {
    customStorage: { consume: (key, rule) => countAttempt(`auth:${key}`, rule.max, rule.window * 1000) },
  },
  session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 600,
      allowedAttempts: 5,
      // Per person and minute. Room for a few typing mistakes; each code stops working after 5 wrong tries anyway.
      rateLimit: { window: 60, max: 10 },
      storeOTP: "hashed",
      sendVerificationOTP: async ({ email, otp }) => { await Notify.signInCode(email, otp); },
    }),
    nextCookies(), // Has to stay last.
  ],
});

export type Session = typeof auth.$Infer.Session;
