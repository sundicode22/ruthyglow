import { Elysia, t } from "elysia";
import { listQuery } from "@/lib/list";
import { productList } from "../schemas";
import { expire } from "@/server/lib/cache";
import { guard } from "@/server/lib/guard";
import { categoryBody, idParams, productBody } from "./model";
import { CatalogService } from "./service";

export const catalogController = new Elysia()
  .use(guard)
  .get("/products", ({ query }) => CatalogService.products(query), { query: productList })
  .get("/products/in-cart", ({ query }) => CatalogService.byVariants(query.sizes.split(",").slice(0, 40)), { query: t.Object({ sizes: t.String({ minLength: 1, maxLength: 3000 }) }) })
  .get("/categories", () => CatalogService.listCategories())
  .group("/admin", (app) =>
    app
      .get("/products", ({ query }) => CatalogService.products(query, { includeHidden: true }), { admin: true, query: productList })
      .get("/categories", ({ query }) => CatalogService.categories(query), { admin: true, query: listQuery })
      .post(
        "/products",
        async ({ body }) => {
          const saved = await CatalogService.saveProduct(null, body);
          expire("catalog");
          return saved;
        },
        { admin: true, body: productBody },
      )
      .put(
        "/products/:id",
        async ({ params, body }) => {
          const saved = await CatalogService.saveProduct(params.id, body);
          expire("catalog");
          return saved;
        },
        { admin: true, params: idParams, body: productBody },
      )
      .delete(
        "/products/:id",
        async ({ params }) => {
          const row = await CatalogService.deleteProduct(params.id);
          expire("catalog", "reviews");
          return row;
        },
        { admin: true, params: idParams },
      )
      .post(
        "/categories",
        async ({ body }) => {
          const saved = await CatalogService.saveCategory(null, body);
          expire("catalog");
          return saved;
        },
        { admin: true, body: categoryBody },
      )
      .put(
        "/categories/:id",
        async ({ params, body }) => {
          const saved = await CatalogService.saveCategory(params.id, body);
          expire("catalog");
          return saved;
        },
        { admin: true, params: idParams, body: categoryBody },
      )
      .delete(
        "/categories/:id",
        async ({ params }) => {
          const row = await CatalogService.deleteCategory(params.id);
          expire("catalog");
          return row;
        },
        { admin: true, params: idParams },
      ),
  );
