import { Elysia, t } from "elysia";
import { expire } from "@/server/lib/cache";
import { guard } from "@/server/lib/guard";
import { ContentService } from "./service";

export const contentController = new Elysia()
  .use(guard)
  .get("/admin/content", () => ContentService.sections(), { admin: true })
  .put(
    "/admin/content/:key",
    async ({ params, body }) => {
      const saved = await ContentService.saveSection(params.key, body.value);
      expire("content");
      return saved;
    },
    { admin: true, body: t.Object({ value: t.Record(t.String(), t.Unknown()) }) },
  )
  .delete(
    "/admin/content/:key",
    async ({ params }) => {
      const row = await ContentService.resetSection(params.key);
      expire("content");
      return row;
    },
    { admin: true },
  );
