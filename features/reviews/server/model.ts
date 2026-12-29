import { t } from "elysia";
import { oneOf } from "@/server/lib/one-of";

export { reviewBody } from "../schemas";

export const reviewStatusBody = t.Object({ status: oneOf(["pending", "approved", "hidden"]) });
