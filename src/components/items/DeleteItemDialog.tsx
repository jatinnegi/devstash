"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { deleteItem } from "@/actions/items";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { DashboardItem } from "@/types/dashboard";

interface DeleteItemDialogProps {
  item: DashboardItem | null;
  // Null while loading.
  onDeleted: (() => void) | null;
}

export function DeleteItemDialog({ item, onDeleted }: DeleteItemDialogProps) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    if (!item) {
      return;
    }
    startTransition(async () => {
      try {
        const result = await deleteItem(item.id);
        if (result.success) {
          toast.success("Item deleted");
          onDeleted?.();
        } else {
          toast.error(result.error);
        }
      } catch {
        // The connection dropped, or the proxy redirected a signed-out user to the sign-in page.
        toast.error("Could not delete. Check your connection and that you're still signed in.");
      }
      setOpen(false);
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={(nextOpen) => !pending && setOpen(nextOpen)}>
      <AlertDialogTrigger
        disabled={!item || !onDeleted}
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label="Delete"
            className="text-destructive hover:text-destructive"
          />
        }
      >
        <Trash2 />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this item?</AlertDialogTitle>
          <AlertDialogDescription className="min-w-0 wrap-anywhere">
            This permanently deletes &ldquo;{item?.title}&rdquo; and removes it from all
            collections. This can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={handleDelete} disabled={pending}>
            {pending ? "Deleting…" : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
