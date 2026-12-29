import type { Answer } from "@/lib/http";
import type { orderUpdateBody } from "./server/model";
import type { OrderService } from "./server/service";

export type { OrderInput } from "./schemas";
export type OrderUpdate = typeof orderUpdateBody.static;
export type OrderDetail = Omit<Answer<typeof OrderService.view>, "userId">;
export type MyOrder = Answer<typeof OrderService.listForUser>["items"][number];
export type AdminOrder = Answer<typeof OrderService.listAll>["items"][number];
export type UpdatedOrder = Answer<typeof OrderService.update>;
/** `paymentLink` is null for WhatsApp orders, or when the payment page could not be opened. */
export type PlacedOrder = { ref: string; token: string; paymentLink: string | null };
