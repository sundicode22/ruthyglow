import { http } from "@/lib/http";
import type { GalleryInput, GalleryPhoto } from "../types";
import type { GalleryList } from "../schemas";
import type { Page } from "@/lib/list";

export const galleryApi = {
  adminList: (params: Partial<GalleryList>) => http.get<Page<GalleryPhoto>>("/admin/gallery", { params }),
  tags: () => http.get<string[]>("/admin/gallery/tags"),
  save: (id: string | null, body: GalleryInput) => (id ? http.put<GalleryPhoto>(`/admin/gallery/${id}`, body) : http.post<GalleryPhoto>("/admin/gallery", body)),
  remove: (id: string) => http.delete<{ id: string }>(`/admin/gallery/${id}`),
};
