"use client";

import { Pencil, Star, Trash2 } from "lucide-react";
import { useState } from "react";

import { DeleteCollectionDialog } from "@/components/collections/DeleteCollectionDialog";
import { EditCollectionDialog } from "@/components/collections/EditCollectionDialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { CollectionDetails } from "@/types/collections";

interface CollectionActionBarProps {
  collection: CollectionDetails;
}

// The buttons on a collection's page. Favorite just shows the collection's state so far.
export function CollectionActionBar({ collection }: CollectionActionBarProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <div className="flex shrink-0 items-center gap-1">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Favorite"
        title="Favorite"
        aria-pressed={collection.isFavorite}
      >
        <Star className={cn(collection.isFavorite && "fill-amber-400 text-amber-400")} />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Edit"
        title="Edit"
        onClick={() => setEditOpen(true)}
      >
        <Pencil />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Delete"
        title="Delete"
        className="text-destructive hover:text-destructive"
        onClick={() => setDeleteOpen(true)}
      >
        <Trash2 />
      </Button>
      <EditCollectionDialog collection={collection} open={editOpen} onOpenChange={setEditOpen} />
      <DeleteCollectionDialog
        collection={collection}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        redirectTo="/collections"
      />
    </div>
  );
}
