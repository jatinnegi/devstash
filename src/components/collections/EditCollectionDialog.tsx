"use client";

import { useTransition } from "react";

import { CollectionForm } from "@/components/collections/CollectionForm";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { CollectionDetails } from "@/types/collections";

interface EditCollectionDialogProps {
  collection: CollectionDetails;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditCollectionDialog({
  collection,
  open,
  onOpenChange,
}: EditCollectionDialogProps) {
  const [pending, startTransition] = useTransition();

  return (
    // Stays open while saving. The form unmounts on close, so it always starts with saved values.
    <Dialog open={open} onOpenChange={(nextOpen) => !pending && onOpenChange(nextOpen)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit collection</DialogTitle>
          <DialogDescription>Change the name and description.</DialogDescription>
        </DialogHeader>
        <CollectionForm
          collection={collection}
          pending={pending}
          startTransition={startTransition}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
