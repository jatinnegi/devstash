"use client";

import { useParams } from "next/navigation";
import { Suspense } from "react";

import { IMAGE_GRID_CLASSES, ITEM_GRID_CLASSES } from "@/components/items/item-grid";
import { Skeleton } from "@/components/ui/skeleton";
import { getSystemItemType } from "@/lib/item-types";

const CARD_COUNT = 6;

interface SkeletonCardsProps {
  isGallery?: boolean;
}

export function SkeletonCards({ isGallery = false }: SkeletonCardsProps) {
  return (
    <div className={isGallery ? IMAGE_GRID_CLASSES : ITEM_GRID_CLASSES}>
      {Array.from({ length: CARD_COUNT }, (_, i) => (
        <Skeleton key={i} className={isGallery ? "aspect-4/3 rounded-xl" : "h-28 rounded-xl"} />
      ))}
    </div>
  );
}

function SkeletonCardsForType() {
  const { type } = useParams<{ type: string }>();
  return <SkeletonCards isGallery={getSystemItemType(type)?.name === "image"} />;
}

// `loading.tsx` gets no params, and the type isn't known yet when the page is prerendered.
export function ItemGridSkeleton() {
  return (
    <Suspense fallback={<SkeletonCards />}>
      <SkeletonCardsForType />
    </Suspense>
  );
}
