import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { getUserPlan } from "@/lib/db/user";
import { createFileKey } from "@/lib/file-keys";
import { canUsePro } from "@/lib/plan";
import { createUploadUrl } from "@/lib/r2";
import { uploadSchema } from "@/lib/validations/uploads";
import type { UploadResponse } from "@/types/uploads";

function jsonResponse(body: UploadResponse, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

// Returns a URL to upload one file directly to R2. Creating the item checks the stored file.
export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return jsonResponse({ success: false, error: "You're signed out. Sign in again." }, 401);
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = uploadSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse({ success: false, error: parsed.error.issues[0].message }, 400);
  }

  try {
    if (!canUsePro(await getUserPlan(userId))) {
      return jsonResponse({ success: false, error: "Uploading files needs the Pro plan." }, 403);
    }

    const { fileName, contentType, size } = parsed.data;
    const key = createFileKey(userId, fileName);
    const uploadUrl = await createUploadUrl(key, { contentType, size });
    return jsonResponse({ success: true, data: { key, uploadUrl } });
  } catch (error) {
    console.error("Preparing the upload failed", error);
    return jsonResponse({ success: false, error: "Something went wrong. Please try again." }, 500);
  }
}
