import { Elysia } from "elysia";
import { expire } from "@/server/lib/cache";
import { cloudinaryConfig } from "@/features/uploads/server/cloudinary";
import { googleKeys } from "@/server/auth";
import { guard } from "@/server/lib/guard";
import { enabledMethods } from "@/features/payments/server/providers";
import { settingsBody } from "../schemas";
import { SettingsService } from "./service";

export const settingsController = new Elysia()
  .use(guard)
  .get("/settings", async () => {
    const settings = await SettingsService.get();
    return { ...settings, paymentMethods: enabledMethods(settings) };
  })
  .get(
    "/admin/connections",
    () => ({
      fapshi: Boolean(process.env.FAPSHI_API_USER && process.env.FAPSHI_API_KEY),
      fapshiLive: process.env.FAPSHI_ENV === "live",
      webhook: Boolean(process.env.FAPSHI_WEBHOOK_SECRET),
      photos: cloudinaryConfig() !== null,
      google: googleKeys() !== null,
      email: Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM),
    }),
    { admin: true },
  )
  .put(
    "/admin/settings",
    async ({ body }) => {
      const saved = await SettingsService.save(body);
      expire("settings");
      return saved;
    },
    { admin: true, body: settingsBody },
  );
