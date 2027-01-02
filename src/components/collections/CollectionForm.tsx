"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type TransitionStartFunction } from "react";
import { toast } from "sonner";

import {
  createCollection,
  updateCollection,
  type CollectionFieldErrors,
} from "@/actions/collections";
import { FormField } from "@/components/auth/FormField";
import { TextareaField } from "@/components/items/TextareaField";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialog";
import type { CollectionDetails } from "@/types/collections";

interface CollectionFormProps {
  // The collection to edit. Without it, the form creates a new one.
  collection?: CollectionDetails;
  pending: boolean;
  startTransition: TransitionStartFunction;
  onClose: () => void;
}

// The server validates the values.
export function CollectionForm({
  collection,
  pending,
  startTransition,
  onClose,
}: CollectionFormProps) {
  const router = useRouter();
  const [name, setName] = useState(collection?.name ?? "");
  const [description, setDescription] = useState(collection?.description ?? "");
  const [errors, setErrors] = useState<CollectionFieldErrors>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      try {
        const input = { name, description };
        const result = collection
          ? await updateCollection(collection.id, input)
          : await createCollection(input);
        if (result.success) {
          toast.success(collection ? "Collection saved" : "Collection created");
          onClose();
          router.refresh();
        } else {
          setErrors(result.fieldErrors ?? {});
          toast.error(result.error, {
            action: result.upgradeRequired && {
              label: "Upgrade",
              onClick: () => {
                // The dialog is in the layout, so it would stay open on top of the settings.
                onClose();
                router.push("/settings");
              },
            },
          });
        }
      } catch {
        // The connection dropped, or the proxy redirected a signed-out user to the sign-in page.
        toast.error(
          `Could not ${collection ? "save" : "create"}. Check your connection and that you're still signed in.`,
        );
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4">
      <fieldset disabled={pending} className="grid min-w-0 gap-4">
        <FormField
          name="name"
          label="Name"
          required
          value={name}
          errors={errors.name}
          onChange={(event) => setName(event.target.value)}
        />
        <TextareaField
          name="description"
          label="Description"
          value={description}
          errors={errors.description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </fieldset>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />} disabled={pending}>
          Cancel
        </DialogClose>
        <Button type="submit" disabled={pending || !name.trim()}>
          {collection
            ? pending
              ? "Saving…"
              : "Save changes"
            : pending
              ? "Creating…"
              : "Create collection"}
        </Button>
      </DialogFooter>
    </form>
  );
}
