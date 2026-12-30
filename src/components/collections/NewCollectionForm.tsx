"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type TransitionStartFunction } from "react";
import { toast } from "sonner";

import { createCollection, type CreateCollectionFieldErrors } from "@/actions/collections";
import { FormField } from "@/components/auth/FormField";
import { TextareaField } from "@/components/items/TextareaField";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialog";

interface NewCollectionFormProps {
  pending: boolean;
  startTransition: TransitionStartFunction;
  onCreated: () => void;
}

// The server validates the values.
export function NewCollectionForm({ pending, startTransition, onCreated }: NewCollectionFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<CreateCollectionFieldErrors>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      try {
        const result = await createCollection({ name, description });
        if (result.success) {
          toast.success("Collection created");
          onCreated();
          router.refresh();
        } else {
          setErrors(result.fieldErrors ?? {});
          toast.error(result.error);
        }
      } catch {
        // The connection dropped, or the proxy redirected a signed-out user to the sign-in page.
        toast.error("Could not create. Check your connection and that you're still signed in.");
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
          {pending ? "Creating…" : "Create collection"}
        </Button>
      </DialogFooter>
    </form>
  );
}
