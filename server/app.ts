import { Elysia } from "elysia";
import { AppError } from "@/server/lib/errors";
import { analyticsController } from "@/features/analytics/server/controller";
import { accountController } from "@/features/auth/server/controller";
import { bookingsController } from "@/features/bookings/server/controller";
import { catalogController } from "@/features/catalog/server/controller";
import { contentController } from "@/features/content/server/controller";
import { customersController } from "@/features/customers/server/controller";
import { galleryController } from "@/features/gallery/server/controller";
import { messagesController } from "@/features/messages/server/controller";
import { reviewsController } from "@/features/reviews/server/controller";
import { ordersController } from "@/features/orders/server/controller";
import { paymentsController } from "@/features/payments/server/controller";
import { servicesController } from "@/features/services/server/controller";
import { settingsController } from "@/features/settings/server/controller";
import { uploadsController } from "@/features/uploads/server/controller";

export const app = new Elysia({ prefix: "/api" })
  .onError({ as: "global" }, ({ error, code, set }) => {
    if (error instanceof AppError) {
      set.status = error.status;
      return { message: error.message };
    }
    if (code === "VALIDATION") {
      set.status = 422;
      const field = error.all[0] && "path" in error.all[0] ? String(error.all[0].path).slice(1) : "";
      return { message: typeof error.customError === "string" ? error.customError : `Please check ${field || "the form"}` };
    }
    if (code === "NOT_FOUND" || code === "PARSE") {
      set.status = code === "PARSE" ? 400 : 404;
      return { message: code === "PARSE" ? "Invalid request" : "Not found" };
    }
    console.error("[api]", error);
    set.status = 500;
    return { message: "Something went wrong. Please try again." };
  })
  .use(accountController)
  .use(settingsController)
  .use(catalogController)
  .use(servicesController)
  .use(bookingsController)
  .use(ordersController)
  .use(paymentsController)
  .use(contentController)
  .use(galleryController)
  .use(reviewsController)
  .use(messagesController)
  .use(customersController)
  .use(analyticsController)
  .use(uploadsController);
