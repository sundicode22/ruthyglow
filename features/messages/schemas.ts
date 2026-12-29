import { z } from "zod";
import { dayFilter, listQuery } from "@/lib/list";
import { email, name, optionalEmail, optionalPhone, requiredText } from "@/lib/schemas";

export const subscribeBody = z.object({ email });

export const messageBody = z
  .object({ name, phone: optionalPhone, email: optionalEmail, message: requiredText("Write at least 5 characters", 3000, 5) })
  .refine((m) => m.phone || m.email, { path: ["phone"], message: "Leave a phone number or an email so we can reply" });
export type MessageInput = z.output<typeof messageBody>;

export const messageList = listQuery.extend({ tab: z.enum(["open", "done"]).optional(), from: dayFilter, to: dayFilter });
export type MessageList = z.output<typeof messageList>;
