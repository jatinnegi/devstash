"use client";

import { Plus } from "lucide-react";
import { useState, useTransition } from "react";

import { NewItemForm } from "@/components/items/NewItemForm";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { CREATABLE_ITEM_TYPES, getItemTypeLabel, type CreatableItemType } from "@/lib/item-types";

interface NewItemDialogProps {
  // Names the button and is selected when the dialog opens. Without it, the button is "New Item".
  type?: CreatableItemType;
}

export function NewItemDialog({ type }: NewItemDialogProps) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const label = `New ${type ? getItemTypeLabel(type.name) : "Item"}`;

  return (
    // Stays open while saving. The form unmounts on close, so it always starts empty.
    <Dialog open={open} onOpenChange={(nextOpen) => !pending && setOpen(nextOpen)}>
      <DialogTrigger
        render={<Button size="lg" variant={type ? "outline" : "default"} aria-label={label} />}
      >
        <Plus />
        <span className="hidden sm:inline">{label}</span>
      </DialogTrigger>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New item</DialogTitle>
          <DialogDescription>Choose a type and fill in the details.</DialogDescription>
        </DialogHeader>
        <NewItemForm
          initialType={type ?? CREATABLE_ITEM_TYPES[0]}
          pending={pending}
          startTransition={startTransition}
          onCreated={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
