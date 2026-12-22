import { readFile } from "node:fs/promises";
import path from "node:path";
import { uploadDir } from "@/services/storage";

/** Serves photographs kept on this server's disk (when Cloudinary is not used). */
export async function GET(_: Request, { params }: RouteContext<"/media/[file]">) {
  const { file } = await params;
  if (!/^[\w-]+\.webp$/.test(file)) return new Response(null, { status: 404 });
  try {
    const data = await readFile(path.join(uploadDir(), file));
    return new Response(new Uint8Array(data), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" } });
  } catch { return new Response(null, { status: 404 }); }
}
