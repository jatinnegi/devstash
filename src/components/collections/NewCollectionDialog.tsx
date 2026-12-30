"use client";

import { FolderPlus } from "lucide-react";
import { useState, useTransition } from "react";

import { NewCollectionForm } from "@/components/collections/NewCollectionForm";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function NewCollectionDialog() {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    // Stays open while saving. The form unmounts on close, so it always starts empty.
    <Dialog open={open} onOpenChange={(nextOpen) => !pending && setOpen(nextOpen)}>
      <DialogTrigger render={<Button variant="outline" size="lg" aria-label="New Collection" />}>
        <FolderPlus />
        <span className="hidden lg:inline">New Collection</span>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New collection</DialogTitle>
          <DialogDescription>Group related items of any type.</DialogDescription>
        </DialogHeader>
        <NewCollectionForm
          pending={pending}
          startTransition={startTransition}
          onCreated={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
