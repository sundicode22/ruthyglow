import { Elysia } from "elysia";
import { idParams } from "@/features/catalog/server/model";
import { expire } from "@/server/lib/cache";
import { guard } from "@/server/lib/guard";
import { galleryBody, galleryList } from "../schemas";
import { GalleryService } from "./service";

export const galleryController = new Elysia()
  .use(guard)
  .get("/admin/gallery", ({ query }) => GalleryService.page(query, { includeHidden: true }), { admin: true, query: galleryList })
  .get("/admin/gallery/tags", () => GalleryService.tags({ includeHidden: true }), { admin: true })
  .post(
    "/admin/gallery",
    async ({ body }) => {
      const saved = await GalleryService.save(null, body);
      expire("gallery");
      return saved;
    },
    { admin: true, body: galleryBody },
  )
  .put(
    "/admin/gallery/:id",
    async ({ params, body }) => {
      const saved = await GalleryService.save(params.id, body);
      expire("gallery");
      return saved;
    },
    { admin: true, params: idParams, body: galleryBody },
  )
  .delete(
    "/admin/gallery/:id",
    async ({ params }) => {
      const row = await GalleryService.remove(params.id);
      expire("gallery");
      return row;
    },
    { admin: true, params: idParams },
  );
