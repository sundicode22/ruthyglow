import { Elysia } from "elysia";
import { auth } from "@/server/auth";
import { AppError } from "./errors";

/**
 * `user: true`  -> any signed-in user
 * `admin: true` -> admins only
 * `maybeUser`   -> user or null, for guest checkout
 */
export const guard = new Elysia({ name: "guard" }).macro({
  maybeUser: {
    async resolve({ request }) {
      const session = await auth.api.getSession({ headers: request.headers });
      return { user: session?.user ?? null };
    },
  },
  user: {
    async resolve({ request }) {
      const session = await auth.api.getSession({ headers: request.headers });
      if (!session) throw new AppError("Please sign in", 401);
      return { user: session.user };
    },
  },
  admin: {
    async resolve({ request }) {
      const session = await auth.api.getSession({ headers: request.headers });
      if (!session) throw new AppError("Please sign in", 401);
      if (session.user.role !== "admin") throw new AppError("Admins only", 403);
      return { user: session.user };
    },
  },
});
