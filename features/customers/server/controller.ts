import { Elysia } from "elysia";
import { listQuery } from "@/lib/list";
import { guard } from "@/server/lib/guard";
import { CustomerService } from "./service";

export const customersController = new Elysia()
  .use(guard)
  .get("/admin/customers", ({ query }) => CustomerService.list(query), { admin: true, query: listQuery });
