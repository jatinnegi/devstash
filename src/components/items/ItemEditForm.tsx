"use client";

import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";

import { updateItem } from "@/actions/items";
import {
  getItemFormValues,
  toItemInput,
  type ItemFormErrors,
} from "@/components/items/item-form";
import { ItemDrawerHeader } from "@/components/items/ItemDrawerHeader";
import { ItemFormFields } from "@/components/items/ItemFormFields";
import { ItemMetadata } from "@/components/items/ItemMetadata";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { getItemTypeFields } from "@/lib/item-types";
import type { ItemDetail } from "@/types/items";

interface ItemEditFormProps {
  item: ItemDetail;
  onCancel: () => void;
  onSaved: (item: ItemDetail) => void;
}

// Replaces the drawer's action bar and details while editing. The server validates the values.
export function ItemEditForm({ item, onCancel, onSaved }: ItemEditFormProps) {
  const [values, setValues] = useState(() => getItemFormValues(item));
  const [errors, setErrors] = useState<ItemFormErrors>({});
  const [pending, startTransition] = useTransition();

  const fields = getItemTypeFields({
    contentType: item.contentType,
    typeName: item.itemType.name,
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      try {
        const result = await updateItem(item.id, toItemInput(values, fields));
        if (result.success) {
          toast.success("Item saved");
          onSaved(result.data);
        } else {
          setErrors(result.fieldErrors ?? {});
          toast.error(result.error);
        }
      } catch {
        // The connection dropped, or the proxy redirected a signed-out user to the sign-in page.
        toast.error("Could not save. Check your connection and that you're still signed in.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-col gap-4 border-b p-5">
        <ItemDrawerHeader item={item} detail={item} />
        <div className="flex items-center gap-2">
          <Button type="submit" disabled={pending || !values.title.trim()}>
            {pending ? "Saving…" : "Save"}
          </Button>
          <Button type="button" variant="outline" disabled={pending} onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-5">
        <fieldset disabled={pending} className="grid min-w-0 gap-4">
          <ItemFormFields
            fields={fields}
            values={values}
            errors={errors}
            onChange={(name, value) => setValues((prev) => ({ ...prev, [name]: value }))}
            disabled={pending}
            autoFocusTitle
          />
        </fieldset>

        <Separator />

        <ItemMetadata item={item} />
      </div>
    </form>
  );
}
