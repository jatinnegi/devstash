"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { deleteCollection } from "@/actions/collections";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { CollectionDetails } from "@/types/collections";

interface DeleteCollectionDialogProps {
  collection: CollectionDetails;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Where to go afterwards, for the collection's own page. Otherwise the page stays open.
  redirectTo?: "/collections";
}

export function DeleteCollectionDialog({
  collection,
  open,
  onOpenChange,
  redirectTo,
}: DeleteCollectionDialogProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      try {
        const result = await deleteCollection(collection.id);
        if (result.success) {
          toast.success("Collection deleted");
          if (redirectTo) {
            // Not `push`: going back would only show "not found".
            router.replace(redirectTo);
          }
          router.refresh();
        } else {
          toast.error(result.error);
        }
      } catch {
        // The connection dropped, or the proxy redirected a signed-out user to the sign-in page.
        toast.error("Could not delete. Check your connection and that you're still signed in.");
      }
      onOpenChange(false);
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={(nextOpen) => !pending && onOpenChange(nextOpen)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this collection?</AlertDialogTitle>
          <AlertDialogDescription className="min-w-0 wrap-anywhere">
            This permanently deletes &ldquo;{collection.name}&rdquo;. Its items are not deleted,
            they just won&apos;t be in this collection anymore.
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
