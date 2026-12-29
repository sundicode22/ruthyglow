import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { cloudinaryConfig, uploadTicket } from "./cloudinary";
import { AppError, notFound } from "@/server/lib/errors";

// Outside /public, because Next only serves public files that existed at build time.
const dir = path.join(/* turbopackIgnore: true */ process.cwd(), "storage", "uploads");

export const UploadService = {
  /** Where the browser sends a photo, and the fields to send with it: Cloudinary when it is set up, this server when not. */
  ticket(): { url: string; fields: Record<string, string> } {
    const config = cloudinaryConfig();
    return config ? uploadTicket(config) : { url: "/api/admin/uploads", fields: {} };
  },
  async save(file: File) {
    // Re-encoding proves it is an image, and removes location data from phone photos.
    const data = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 50_000_000 })
      .rotate()
      .resize({ width: 1800, height: 2200, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer()
      .catch(() => {
        throw new AppError("That file is not a photo we can read. Use JPG, PNG or WebP.");
      });
    const name = `${randomUUID()}.webp`;
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), data);
    return { url: `/api/uploads/${name}` };
  },
  read: (name: string) =>
    readFile(path.join(dir, name)).catch(() => {
      throw notFound("Photo");
    }),
};
