import { Elysia } from "elysia";
import { guard } from "@/server/lib/guard";
import { clientIp, rateLimit } from "@/server/lib/rate-limit";
import { emailSchema, newPasswordSchema } from "../schemas";
import { AccountService } from "./service";

/** What Better Auth's own routes, under /api/auth, do not cover. */
export const accountController = new Elysia()
  .use(guard)
  .get("/account/options", () => AccountService.options())
  .post(
    "/account/code",
    async ({ body, request }) => {
      const email = body.email.toLowerCase();
      await rateLimit(`code:${clientIp(request)}`, 10, 10 * 60_000);
      await rateLimit(`code:${email}`, 5, 10 * 60_000);
      return AccountService.sendCode(email);
    },
    { body: emailSchema },
  )
  .post("/account/password", ({ body, request }) => AccountService.addPassword(body.newPassword, request.headers), { user: true, body: newPasswordSchema });
