"use client";

import Image, { type ImageLoaderProps, type ImageProps } from "next/image";
import { isCloudinary, transformPhoto } from "@/lib/image";

const loader = ({ src, width }: ImageLoaderProps) => transformPhoto(src, `c_limit,w_${width},q_auto,f_auto`);

/** next/image for every photo on the site. Cloudinary photos are resized and served by Cloudinary, the rest by Next. */
export function Photo({ alt, src, ...props }: Omit<ImageProps, "loader" | "src"> & { src: string }) {
  return <Image {...props} src={src} alt={alt} loader={isCloudinary(src) ? loader : undefined} />;
}
