import { Elysia, t } from "elysia";
import { AppError } from "@/server/lib/errors";
import { safeEqual } from "@/server/lib/ids";
import { clientIp, rateLimit } from "@/server/lib/rate-limit";
import { PaymentService } from "./service";

export const paymentsController = new Elysia().post(
  "/payments/fapshi/webhook",
  async ({ body, headers, request }) => {
    await rateLimit(`webhook:${clientIp(request)}`, 120, 60_000);
    const secret = process.env.FAPSHI_WEBHOOK_SECRET;
    if (!secret || !safeEqual(headers["x-wh-secret"] ?? "", secret)) throw new AppError("Invalid secret", 401);
    await PaymentService.sync(body.transId);
    return { ok: true };
  },
  { body: t.Object({ transId: t.String({ maxLength: 100 }) }, { additionalProperties: true }) },
);
