import crypto from "crypto";
import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/supabase/server";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_BYTES,
  validateImageMagicBytes,
} from "@/lib/validation";

export const runtime = "nodejs";

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(request: Request) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Image file is required." }, { status: 400 });
  }

  if (
    !ALLOWED_IMAGE_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
    )
  ) {
    return NextResponse.json(
      { error: "Only JPEG, PNG, and WebP images are permitted." },
      { status: 415 }
    );
  }

  if (file.size === 0 || file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json(
      { error: "Image must be between 1 byte and 5 MB." },
      { status: 413 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);

  if (!validateImageMagicBytes(bytes, file.type)) {
    return NextResponse.json(
      { error: "Uploaded file contents do not match the declared image type." },
      { status: 400 }
    );
  }

  const ext = EXT_BY_MIME[file.type] ?? "jpg";
  const path = `catalog/${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;

  const { error: uploadError } = await admin.supabase.storage
    .from("jewelry-media")
    .upload(path, bytes, {
      contentType: file.type,
      cacheControl: "31536000",
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  const {
    data: { publicUrl },
  } = admin.supabase.storage.from("jewelry-media").getPublicUrl(path);

  return NextResponse.json({ url: publicUrl, path });
}
