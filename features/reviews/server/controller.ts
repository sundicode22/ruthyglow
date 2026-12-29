import { Elysia } from "elysia";
import { idParams } from "@/features/catalog/server/model";
import { expire } from "@/server/lib/cache";
import { guard } from "@/server/lib/guard";
import { limitForm } from "@/server/lib/rate-limit";
import { reviewList } from "../schemas";
import { reviewBody, reviewStatusBody } from "./model";
import { ReviewService } from "./service";

export const reviewsController = new Elysia()
  .use(guard)
  .post(
    "/reviews",
    async ({ body, request }) => {
      await limitForm(request);
      return ReviewService.add(body);
    },
    { body: reviewBody },
  )
  .get("/admin/reviews", ({ query }) => ReviewService.listAll(query), { admin: true, query: reviewList })
  .patch(
    "/admin/reviews/:id",
    async ({ params, body }) => {
      const saved = await ReviewService.setStatus(params.id, body.status);
      expire("reviews");
      return saved;
    },
    { admin: true, params: idParams, body: reviewStatusBody },
  )
  .delete(
    "/admin/reviews/:id",
    async ({ params }) => {
      const row = await ReviewService.remove(params.id);
      expire("reviews");
      return row;
    },
    { admin: true, params: idParams },
  );
