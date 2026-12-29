import { Elysia, t } from "elysia";
import { guard } from "@/server/lib/guard";
import { UploadService } from "./service";

export const uploadsController = new Elysia()
  .use(guard)
  .get(
    "/uploads/:file",
    async ({ params }) =>
      new Response(new Uint8Array(await UploadService.read(params.file)), {
        headers: { "content-type": "image/webp", "cache-control": "public, max-age=31536000, immutable" },
      }),
    { params: t.Object({ file: t.String({ pattern: "^[0-9a-f-]{36}\\.webp$" }) }) },
  )
  .post("/admin/uploads/ticket", () => UploadService.ticket(), { admin: true })
  .post("/admin/uploads", ({ body }) => UploadService.save(body.file), {
    admin: true,
    body: t.Object({ file: t.File({ maxSize: "10m" }) }),
  });
