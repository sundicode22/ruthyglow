import axios, { isAxiosError } from "axios";
import { http } from "@/lib/http";

/** Where to send the photo, and the signed fields to send with it. */
type UploadTicket = { url: string; fields: Record<string, string> };

export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE = 30 * 1024 * 1024;
/** Cloudinary's free plan refuses larger photos. */
const MAX_UPLOAD = 10 * 1024 * 1024;
const MAX_SIDE = 2400;
const SMALL_ENOUGH = 1024 * 1024;

/** Why a file cannot be used, or null when it is fine. */
export function photoProblem(file: File) {
  if (!PHOTO_TYPES.includes(file.type)) return "Use a JPG, PNG or WebP photo";
  if (file.size > MAX_FILE) return "This photo is over 30 MB";
  return null;
}

/** Makes big photos smaller before they are sent, so uploads are quick on mobile data. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
    throw new Error("This file is damaged or is not a photo");
  });
  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= SMALL_ENOUGH) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    // PNG and WebP can be see-through, which JPG cannot keep.
    const type = file.type === "image/jpeg" ? "image/jpeg" : "image/webp";
    const small = await new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.9));
    return small && small.size < file.size ? small : file;
  } finally {
    bitmap.close();
  }
}

type Options = { signal: AbortSignal; onProgress: (percent: number) => void };

/** Sends one photo straight to Cloudinary, or to our own server when Cloudinary is not set up. Returns its address. */
export async function uploadPhoto(file: File, { signal, onProgress }: Options): Promise<string> {
  const photo = await shrink(file);
  if (photo.size > MAX_UPLOAD) throw new Error("This photo is too large. Use one under 10 MB");
  signal.throwIfAborted();
  const { url, fields } = await http.post<UploadTicket>("/admin/uploads/ticket", {}, { signal });

  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.append(name, value);
  form.append("file", photo, file.name);

  try {
    // Plain axios, not our API client: this usually goes to Cloudinary.
    const { data } = await axios.post<{ secure_url?: string; url: string }>(url, form, {
      signal,
      onUploadProgress: ({ progress = 0 }) => onProgress(Math.round(progress * 100)),
    });
    return data.secure_url ?? data.url;
  } catch (error) {
    if (!isAxiosError<{ message?: string; error?: { message?: string } }>(error) || axios.isCancel(error)) throw error;
    const { response } = error;
    if (!response) throw new Error("The upload stopped. Check your connection and try again");
    if (response.data?.error) console.error("[cloudinary]", response.status, response.data.error.message);
    throw new Error(response.data?.message ?? (response.status === 401 ? "Cloudinary refused the upload. Check CLOUDINARY_URL on the server" : "The photo could not be uploaded. Please try again"));
  }
}
