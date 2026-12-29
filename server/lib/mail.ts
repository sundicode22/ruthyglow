import { Resend } from "resend";

type Message = {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  /** Resend drops a second email with the same key for 24 hours. */
  key?: string;
};

/** Never throws: a mail problem must not undo an order, a booking or a payment. */
export async function sendMail({ to, subject, html, text, replyTo, key }: Message): Promise<boolean> {
  const { RESEND_API_KEY, MAIL_FROM } = process.env;
  if (!RESEND_API_KEY || !MAIL_FROM) {
    if (process.env.NODE_ENV === "development") console.info(`[mail] RESEND_API_KEY or MAIL_FROM is not set. Would send “${subject}”:\n${text}`);
    else if (process.env.NODE_ENV === "production") console.error("[mail] RESEND_API_KEY or MAIL_FROM is not set, email was not sent");
    return false;
  }
  try {
    const { error } = await new Resend(RESEND_API_KEY).emails.send({ from: MAIL_FROM, to, subject, html, text, replyTo }, key ? { idempotencyKey: key } : undefined);
    if (error) console.error("[mail] Resend refused the email:", error.name, error.message);
    return !error;
  } catch (error) {
    console.error("[mail] could not reach Resend", error);
    return false;
  }
}
