/**
 * Photos are stored as an address: one of our own files (/images/…), a file uploaded
 * without Cloudinary (/api/uploads/…), or a Cloudinary address.
 */
export const PHOTO_URL = "^(/(images|api/uploads)/[\\w.-]+|https://res\\.cloudinary\\.com/[\\w-]+/image/upload/[\\w./-]+)$";
const photoUrl = new RegExp(PHOTO_URL);
export const isPhotoUrl = (value: string) => photoUrl.test(value);

export const isCloudinary = (src: string) => src.startsWith("https://res.cloudinary.com/");

/** Asks Cloudinary for a changed copy of a photo, such as a smaller one. Other addresses are returned as they are. */
export const transformPhoto = (src: string, options: string) => (isCloudinary(src) ? src.replace("/image/upload/", `/image/upload/${options}/`) : src);

/** The size and file type that chat apps and social networks show in a link preview. */
export const sharePhoto = (src: string) => transformPhoto(src, "c_fill,g_auto,w_1200,h_630,q_auto,f_jpg");
