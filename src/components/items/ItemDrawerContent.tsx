"use client";

import { ItemActionBar } from "@/components/items/ItemActionBar";
import { ItemDetails } from "@/components/items/ItemDetails";
import { ItemDrawerHeader } from "@/components/items/ItemDrawerHeader";
import { ItemDrawerMessage } from "@/components/items/ItemDrawerMessage";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useItemDetail } from "@/hooks/useItemDetail";
import type { DashboardItem } from "@/types/dashboard";

interface ItemDrawerContentProps {
  itemId: string;
  preview: DashboardItem | null;
}

export function ItemDrawerContent({ itemId, preview }: ItemDrawerContentProps) {
  const { state, retry } = useItemDetail(itemId);

  if (state.status === "notFound") {
    return (
      <ItemDrawerMessage
        title="Item not found"
        description="It may have been deleted, or the link is wrong."
      />
    );
  }
  if (state.status === "signedOut") {
    return (
      <ItemDrawerMessage
        title="You're signed out"
        description="Reload the page to sign in again."
        action={<Button onClick={() => window.location.reload()}>Reload</Button>}
      />
    );
  }
  if (state.status === "error") {
    return (
      <ItemDrawerMessage
        title="Couldn't load this item"
        description="Check your connection and try again."
        action={<Button onClick={retry}>Try again</Button>}
      />
    );
  }

  const detail = state.status === "success" ? state.item : null;

  return (
    <>
      <div className="flex flex-col gap-4 border-b p-5">
        <ItemDrawerHeader item={detail ?? preview} detail={detail} />
        <ItemActionBar item={detail ?? preview} copyText={detail && (detail.url ?? detail.content)} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {detail ? <ItemDetails item={detail} /> : <ItemDetailsSkeleton />}
      </div>
    </>
  );
}

function ItemDetailsSkeleton() {
  return (
    <div role="status" aria-label="Loading item" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-3/4" />
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-48 w-full rounded-lg" />
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-12" />
        <Skeleton className="h-5 w-40" />
      </div>
    </div>
  );
}
