import { http } from "@/lib/http";
import type { ListQuery, Page } from "@/lib/list";
import type { ProductList } from "../schemas";
import type { CategoryInput, CategoryItem, ProductInput, ProductItem, SavedCategory, SavedProduct } from "../types";

type Deleted = { id: string };

export const catalogApi = {
  products: (params: Partial<ProductList>) => http.get<Page<ProductItem>>("/products", { params }),
  /** The products behind the sizes in a cart. */
  inCart: (sizes: string[]) => http.get<ProductItem[]>("/products/in-cart", { params: { sizes: sizes.join(",") } }),
  adminProducts: (params: Partial<ProductList>) => http.get<Page<ProductItem>>("/admin/products", { params }),
  saveProduct: (id: string | null, body: ProductInput) => (id ? http.put<SavedProduct>(`/admin/products/${id}`, body) : http.post<SavedProduct>("/admin/products", body)),
  deleteProduct: (id: string) => http.delete<Deleted>(`/admin/products/${id}`),
  categories: () => http.get<CategoryItem[]>("/categories"),
  adminCategories: (params: Partial<ListQuery>) => http.get<Page<CategoryItem>>("/admin/categories", { params }),
  saveCategory: (id: string | null, body: CategoryInput) => (id ? http.put<SavedCategory>(`/admin/categories/${id}`, body) : http.post<SavedCategory>("/admin/categories", body)),
  deleteCategory: (id: string) => http.delete<Deleted>(`/admin/categories/${id}`),
};
