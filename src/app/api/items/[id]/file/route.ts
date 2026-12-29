import { auth } from "@/auth";
import { getAttachmentHeader } from "@/lib/content-disposition";
import { getItemFile } from "@/lib/db/items";
import { getStoredFile } from "@/lib/r2";
import { itemIdSchema } from "@/lib/validations/items";

function errorResponse(message: string, status: number) {
  return new Response(message, { status, headers: { "Cache-Control": "private, no-store" } });
}

// Sends the file of an item through the app, so only its owner can read it. Also used as the
// source of image previews: `<img>` ignores that it is sent as a download.
export async function GET(request: Request, { params }: RouteContext<"/api/items/[id]/file">) {
  const { id } = await params;

  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return errorResponse("Not signed in", 401);
  }

  const parsedId = itemIdSchema.safeParse(id);
  if (!parsedId.success) {
    return errorResponse("File not found", 404);
  }

  try {
    const itemFile = await getItemFile(userId, parsedId.data);
    const file = itemFile && (await getStoredFile(itemFile.key, request.signal));
    if (!file) {
      return errorResponse("File not found", 404);
    }

    return new Response(file.body, {
      headers: {
        "Content-Type": file.contentType,
        "Content-Length": String(file.size),
        "Content-Disposition": getAttachmentHeader(itemFile.fileName),
        "Cache-Control": "private, no-store",
        // An uploaded file must never run as a page on this domain (SVGs can contain scripts).
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      },
    });
  } catch (error) {
    console.error("Loading the file failed", error);
    return errorResponse("Something went wrong. Please try again.", 500);
  }
}
