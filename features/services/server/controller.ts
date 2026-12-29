import { Elysia } from "elysia";
import { expire } from "@/server/lib/cache";
import { guard } from "@/server/lib/guard";
import { idParams } from "@/features/catalog/server/model";
import { serviceBody, serviceList } from "../schemas";
import { StudioService } from "./service";

export const servicesController = new Elysia()
  .use(guard)
  .get("/services", ({ query }) => StudioService.page(query), { query: serviceList })
  .get("/admin/services", ({ query }) => StudioService.page(query, { includeHidden: true }), { admin: true, query: serviceList })
  .post(
    "/admin/services",
    async ({ body }) => {
      const saved = await StudioService.save(null, body);
      expire("services");
      return saved;
    },
    { admin: true, body: serviceBody },
  )
  .put(
    "/admin/services/:id",
    async ({ params, body }) => {
      const saved = await StudioService.save(params.id, body);
      expire("services");
      return saved;
    },
    { admin: true, params: idParams, body: serviceBody },
  )
  .delete(
    "/admin/services/:id",
    async ({ params }) => {
      const row = await StudioService.remove(params.id);
      expire("services");
      return row;
    },
    { admin: true, params: idParams },
  );
