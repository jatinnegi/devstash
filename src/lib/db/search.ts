import "server-only";

import { prisma } from "@/lib/db";
import { getUserPlan } from "@/lib/db/user";
import { canUsePro } from "@/lib/plan";
import type { SearchItem } from "@/types/search";

// Every app page loads the previews of all items, so they have to stay short.
const CONTENT_PREVIEW_LENGTH = 200;

interface ContentPreviewRow {
  id: string;
  preview: string;
}

// The start of each item's text (the URL for links), cut off in the database because content has
// no size limit. Searching content is a Pro feature, so without it nothing is loaded.
async function getContentPreviews(userId: string): Promise<Map<string, string>> {
  if (!canUsePro(await getUserPlan(userId))) {
    return new Map();
  }

  const rows = await prisma.$queryRaw<ContentPreviewRow[]>`
    SELECT "id", LEFT(COALESCE("url", "content"), ${CONTENT_PREVIEW_LENGTH}::int) AS "preview"
    FROM "Item"
    WHERE "userId" = ${userId}
      AND COALESCE("url", "content") IS NOT NULL
  `;
  return new Map(rows.map(({ id, preview }) => [id, preview.replace(/\s+/g, " ").trim()]));
}

// All of the user's items for the command palette, in the same order as the recent items.
export async function getSearchItems(userId: string): Promise<SearchItem[]> {
  const [items, previews] = await Promise.all([
    prisma.item.findMany({
      where: { userId },
      orderBy: [{ lastUsedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
      select: {
        id: true,
        title: true,
        itemType: { select: { id: true, name: true, slug: true, icon: true, color: true } },
        tags: { select: { name: true }, orderBy: { name: "asc" } },
      },
    }),
    getContentPreviews(userId),
  ]);

  return items.map(({ id, title, itemType, tags }) => ({
    id,
    title,
    itemType,
    tags: tags.map((tag) => tag.name),
    contentPreview: previews.get(id) ?? null,
  }));
}
