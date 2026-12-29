"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useAction } from "@/hooks/use-action";
import { queryKeys } from "@/lib/query-keys";
import { galleryApi } from "../api/gallery.api";
import type { GalleryInput } from "../types";
import type { GalleryList } from "../schemas";

export const useAdminGallery = (params: Partial<GalleryList>) =>
  useQuery({ queryKey: [...queryKeys.adminGallery, params], queryFn: () => galleryApi.adminList(params), placeholderData: keepPreviousData });
export const useGalleryTags = () => useQuery({ queryKey: queryKeys.galleryTags, queryFn: galleryApi.tags });
/** Without an id, a new photo is added. */
export const useSavePhoto = (id: string | null) => useAction((body: GalleryInput) => galleryApi.save(id, body), [queryKeys.adminGallery], "Photo saved");
export const useDeletePhoto = () => useAction(galleryApi.remove, [queryKeys.adminGallery], "Photo deleted");
