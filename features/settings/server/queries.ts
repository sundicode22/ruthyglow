import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { SettingsService } from "./service";

// Cached for the public pages. The dashboard expires the tag when something changes.

export async function getSettings() {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");
  return SettingsService.get();
}
