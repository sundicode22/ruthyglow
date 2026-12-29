import { z } from "zod";
import { isPhotoUrl } from "./image";

/** Building blocks for the features' schemas. The forms and the API use the same ones. */

export const requiredText = (missing: string, max: number, min = 1) => z.string({ error: missing }).trim().min(min, missing).max(max, `Use up to ${max} characters`);
export const shortText = (max: number) => z.string().trim().max(max, `Use up to ${max} characters`);
/** An empty box is saved as "nothing". */
export const optionalText = (max: number) => shortText(max).nullable().transform((v) => v || null);

export const name = requiredText("Enter your name", 100, 2);
const PHONE = /^\+?[\d\s()-]{8,20}$/;
export const phone = z.string({ error: "Enter your phone number" }).trim().min(1, "Enter your phone number").regex(PHONE, "Enter a valid phone number, for example 6 70 00 00 00");
export const optionalPhone = z.string().trim().refine((v) => !v || PHONE.test(v), "Enter a valid phone number, for example 6 70 00 00 00").nullable().transform((v) => v || null);
export const email = z.string({ error: "Enter your email" }).trim().min(1, "Enter your email").max(200, "Use up to 200 characters").pipe(z.email("Enter a valid email"));
export const optionalEmail = z.string().trim().max(200, "Use up to 200 characters").refine((v) => !v || z.email().safeParse(v).success, "Enter a valid email").nullable().transform((v) => v || null);

export const contact = { name, phone, email: optionalEmail };

export const whole = (min: number, max = 100_000_000) =>
  z.number({ error: "Enter a number" }).int("Use a whole number").min(min, `Use ${min} or more`).max(max, `Use ${max} or less`);
export const day = z.string({ error: "Choose a day" }).regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a day");
export const slug = requiredText("Enter a web address", 100).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use small letters, numbers and dashes");
export const photo = z.string({ error: "Add a photo" }).max(300).refine(isPhotoUrl, "Add a photo");
