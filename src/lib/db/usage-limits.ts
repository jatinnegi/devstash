import "server-only";

import { prisma } from "@/lib/db";
import { canUsePro, FREE_LIMITS } from "@/lib/plan";

// Two requests at the same moment can both pass, so a user can end up slightly over the limit.
export async function canAddItem(userId: string, user: { isPro: boolean }): Promise<boolean> {
  return canUsePro(user) || (await prisma.item.count({ where: { userId } })) < FREE_LIMITS.items;
}

export async function canAddCollection(userId: string, user: { isPro: boolean }): Promise<boolean> {
  return (
    canUsePro(user) ||
    (await prisma.collection.count({ where: { userId } })) < FREE_LIMITS.collections
  );
}
