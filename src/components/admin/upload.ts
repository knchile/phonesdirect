/** Shrinks a phone photo in the browser first: quicker on mobile data and under the server's size limit. */
export async function uploadPhoto(file: File): Promise<string> {
  let body: Blob = file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    const out = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", 0.9));
    if (out && out.size < file.size) body = out;
  } catch { /* let the server decide whether it can read the file */ }
  const form = new FormData();
  form.set("file", body, "photo");
  const res = await fetch("/api/admin/upload", { method: "POST", body: form });
  const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !data.url) throw new Error(data.error ?? "The upload failed. Please try again.");
  return data.url;
}
