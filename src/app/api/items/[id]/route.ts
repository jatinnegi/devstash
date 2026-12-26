import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { getItemById } from "@/lib/db/items";
import { itemIdSchema } from "@/lib/validations/items";
import type { ItemDetailResponse } from "@/types/items";

function jsonResponse(body: ItemDetailResponse, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET(_request: Request, { params }: RouteContext<"/api/items/[id]">) {
  const { id } = await params;

  // Not `getCurrentUserId()`, which redirects to the sign-in page instead of returning a 401.
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return jsonResponse({ success: false, error: "Not signed in" }, 401);
  }

  const parsedId = itemIdSchema.safeParse(id);
  if (!parsedId.success) {
    return jsonResponse({ success: false, error: "Item not found" }, 404);
  }

  try {
    const item = await getItemById(userId, parsedId.data);
    return item
      ? jsonResponse({ success: true, data: item })
      : jsonResponse({ success: false, error: "Item not found" }, 404);
  } catch (error) {
    console.error("Loading the item failed", error);
    return jsonResponse({ success: false, error: "Something went wrong. Please try again." }, 500);
  }
}
