import { t } from "elysia";

export { categoryBody, type CategoryInput, productBody, type ProductInput } from "../schemas";

export const idParams = t.Object({ id: t.String({ maxLength: 64 }) });
