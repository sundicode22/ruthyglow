import { createHash, randomUUID } from "node:crypto";

/** Reads CLOUDINARY_URL, the single value copied from the Cloudinary console: cloudinary://<key>:<secret>@<cloud name> */
export function cloudinaryConfig() {
  const match = /^cloudinary:\/\/(\d+):([\w-]+)@([\w-]+)$/.exec(process.env.CLOUDINARY_URL?.trim() ?? "");
  return match && { apiKey: match[1], apiSecret: match[2], cloudName: match[3] };
}

/** https://cloudinary.com/documentation/authentication_signatures */
export function signParams(params: Record<string, string>, secret: string) {
  const text = Object.keys(params).sort().map((name) => `${name}=${params[name]}`).join("&");
  return createHash("sha1").update(text + secret).digest("hex");
}

/**
 * Lets the browser send one photo straight to Cloudinary. The secret stays here: only these exact
 * fields are signed, and Cloudinary accepts them for one hour.
 */
export function uploadTicket({ apiKey, apiSecret, cloudName }: NonNullable<ReturnType<typeof cloudinaryConfig>>) {
  const params = {
    allowed_formats: "jpg,png,webp",
    public_id: `ruthyglow/${randomUUID()}`,
    timestamp: String(Math.floor(Date.now() / 1000)),
    // Applied before the photo is stored. Re-encoding also removes the location saved by phones.
    transformation: "c_limit,h_2400,w_2400",
  };
  return {
    url: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    fields: { ...params, api_key: apiKey, signature: signParams(params, apiSecret) } as Record<string, string>,
  };
}
