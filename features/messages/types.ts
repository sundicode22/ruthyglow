import type { Answer } from "@/lib/http";
import type { MessageService } from "./server/service";

export type { MessageInput } from "./schemas";
export type ContactMessage = Answer<typeof MessageService.list>["items"][number];
export type Subscriber = Answer<typeof MessageService.subscribers>["items"][number];
