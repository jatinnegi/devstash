"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";

import { setCollectionFavorite } from "@/actions/collections";
import { DeleteCollectionDialog } from "@/components/collections/DeleteCollectionDialog";
import { EditCollectionDialog } from "@/components/collections/EditCollectionDialog";
import { FavoriteStar } from "@/components/shared/FavoriteStar";
import { Button } from "@/components/ui/button";
import { useFavorite } from "@/hooks/useFavorite";
import type { CollectionDetails } from "@/types/collections";

interface CollectionActionBarProps {
  collection: CollectionDetails;
}

// The buttons on a collection's page.
export function CollectionActionBar({ collection }: CollectionActionBarProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const { isFavorite, toggleFavorite } = useFavorite({
    isFavorite: collection.isFavorite,
    save: (next) => setCollectionFavorite(collection.id, next),
  });

  return (
    <div className="flex shrink-0 items-center gap-1">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Favorite"
        title="Favorite"
        aria-pressed={isFavorite}
        onClick={toggleFavorite}
      >
        <FavoriteStar isFavorite={isFavorite} />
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
