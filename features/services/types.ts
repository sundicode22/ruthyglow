import type { Answer } from "@/lib/http";
import type { StudioService } from "./server/service";

export type { ServiceInput } from "./schemas";
export type ServiceItem = Answer<typeof StudioService.page>["items"][number];
export type SavedService = Answer<typeof StudioService.save>;
