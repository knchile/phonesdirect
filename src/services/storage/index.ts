import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { newToken } from "@/lib/crypto";

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // Vercel rejects request bodies above 4.5 MB
export class UploadError extends Error {}

export const uploadDir = () => path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR || "./storage/uploads");

const cloudinary = () => {
  const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env;
  return cloud && key && secret ? { cloud, key, secret } : null;
};

/** Decode and re-encode: this proves the file is an image and strips GPS and other metadata. */
async function normalise(input: Buffer): Promise<Buffer> {
  if (input.length > MAX_UPLOAD_BYTES) throw new UploadError("That photo is larger than 4 MB. Choose a smaller one.");
  try {
    const img = sharp(input, { limitInputPixels: 60_000_000, failOn: "error" });
    const meta = await img.metadata();
    if (!["jpeg", "png", "webp", "avif", "heif"].includes(meta.format ?? "")) throw new Error("format");
    return await img.rotate().resize(2000, 2000, { fit: "inside", withoutEnlargement: true }).webp({ quality: 86 }).toBuffer();
  } catch {
    throw new UploadError("That file is not a photo we can read. Use JPG, PNG or WebP.");
  }
}

export async function storeImage(input: Buffer): Promise<string> {
  const data = await normalise(input);
  const c = cloudinary();
  if (c) {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const folder = "phonedirect";
    const signature = createHash("sha1").update(`folder=${folder}&timestamp=${timestamp}${c.secret}`).digest("hex");
    const form = new FormData();
    form.set("file", new Blob([new Uint8Array(data)], { type: "image/webp" }), "photo.webp");
    form.set("api_key", c.key); form.set("timestamp", timestamp); form.set("folder", folder); form.set("signature", signature);
    const res = await fetch(`https://api.cloudinary.com/v1_1/${c.cloud}/image/upload`, { method: "POST", body: form, signal: AbortSignal.timeout(45_000) });
    const body = (await res.json().catch(() => null)) as { secure_url?: string; error?: { message?: string } } | null;
    if (!res.ok || !body?.secure_url) {
      console.error("[upload] cloudinary", res.status, body?.error?.message);
      throw new UploadError("The photo service did not accept the upload. Try again.");
    }
    return body.secure_url;
  }
  if (process.env.VERCEL) throw new UploadError("Photo storage is not set up. Add the CLOUDINARY_* variables.");
  const name = `${newToken(16)}.webp`;
  await mkdir(uploadDir(), { recursive: true });
  await writeFile(path.join(uploadDir(), name), data);
  return `/media/${name}`;
}

