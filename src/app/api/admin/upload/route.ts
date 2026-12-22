import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth";
import { siteUrl } from "@/lib/env";
import { MAX_UPLOAD_BYTES, storeImage, UploadError } from "@/services/storage";

export const maxDuration = 60;

export async function POST(req: Request) {
  if (!(await getAdmin())) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  // Route handlers do not get the Origin check that server actions have.
  const origin = req.headers.get("origin");
  if (!origin || (origin !== siteUrl() && new URL(origin).host !== req.headers.get("host"))) return NextResponse.json({ error: "Refused." }, { status: 403 });
  if (Number(req.headers.get("content-length") ?? 0) > MAX_UPLOAD_BYTES + 100_000) return NextResponse.json({ error: "That photo is larger than 4 MB." }, { status: 413 });
  try {
    const file = (await req.formData()).get("file");
    if (!(file instanceof File) || !file.size) return NextResponse.json({ error: "Choose a photo." }, { status: 400 });
    return NextResponse.json({ url: await storeImage(Buffer.from(await file.arrayBuffer())) });
  } catch (e) {
    if (e instanceof UploadError) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error("[upload]", e);
    return NextResponse.json({ error: "The upload failed. Please try again." }, { status: 500 });
  }
}
