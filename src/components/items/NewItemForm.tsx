"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type TransitionStartFunction } from "react";
import { toast } from "sonner";

import { createItem } from "@/actions/items";
import {
  EMPTY_ITEM_FORM,
  toItemInput,
  type ItemFormErrors,
} from "@/components/items/item-form";
import { ItemFormFields } from "@/components/items/ItemFormFields";
import { ItemTypePicker } from "@/components/items/ItemTypePicker";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialog";
import {
  CREATABLE_ITEM_TYPES,
  getItemTypeFields,
  type CreatableItemType,
} from "@/lib/item-types";

interface NewItemFormProps {
  pending: boolean;
  startTransition: TransitionStartFunction;
  onCreated: () => void;
}

// The server validates the values.
export function NewItemForm({ pending, startTransition, onCreated }: NewItemFormProps) {
  const router = useRouter();
  const [type, setType] = useState<CreatableItemType>(CREATABLE_ITEM_TYPES[0]);
  // Kept when the type changes, so switching back and forth loses nothing.
  const [values, setValues] = useState(EMPTY_ITEM_FORM);
  const [errors, setErrors] = useState<ItemFormErrors>({});

  const fields = getItemTypeFields({ contentType: type.contentType, typeName: type.name });

  function handleTypeChange(nextType: CreatableItemType) {
    setType(nextType);
    setErrors({});
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      try {
        const result = await createItem({ type: type.name, ...toItemInput(values, fields) });
        if (result.success) {
          toast.success("Item created");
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
    <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-col">
      {/* The padding leaves room for focus rings, which the scroll area would cut off. */}
      <div className="-mx-4 min-h-0 overflow-y-auto px-4 pt-1 pb-4">
        <fieldset disabled={pending} className="grid min-w-0 gap-4">
          <ItemTypePicker value={type} onChange={handleTypeChange} />
          <ItemFormFields
            fields={fields}
            values={values}
            errors={errors}
            onChange={(name, value) => setValues((prev) => ({ ...prev, [name]: value }))}
            disabled={pending}
          />
        </fieldset>
      </div>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />} disabled={pending}>
          Cancel
        </DialogClose>
        <Button type="submit" disabled={pending || !values.title.trim()}>
          {pending ? "Creating…" : "Create item"}
        </Button>
      </DialogFooter>
    </form>
  );
}
