"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type TransitionStartFunction } from "react";
import { toast } from "sonner";

import { createItem, type CreateItemFieldErrors } from "@/actions/items";
import { FileUpload } from "@/components/items/FileUpload";
import { EMPTY_ITEM_FORM, toItemInput } from "@/components/items/item-form";
import { ItemFormFields } from "@/components/items/ItemFormFields";
import { ItemTypePicker } from "@/components/items/ItemTypePicker";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialog";
import { useFileUpload } from "@/hooks/useFileUpload";
import { isFileItemTypeName } from "@/lib/file-types";
import { getItemTypeFields, type SystemItemType } from "@/lib/item-types";

interface NewItemFormProps {
  initialType: SystemItemType;
  pending: boolean;
  startTransition: TransitionStartFunction;
  onClose: () => void;
}

// The server validates the values.
export function NewItemForm({
  initialType,
  pending,
  startTransition,
  onClose,
}: NewItemFormProps) {
  const router = useRouter();
  const [type, setType] = useState(initialType);
  // Kept when the type changes, so switching back and forth loses nothing.
  const [values, setValues] = useState(EMPTY_ITEM_FORM);
  const [errors, setErrors] = useState<CreateItemFieldErrors>({});

  const upload = useFileUpload();

  const fields = getItemTypeFields({ contentType: type.contentType, typeName: type.name });

  function handleTypeChange(nextType: SystemItemType) {
    setType(nextType);
    setErrors({});
    // Files and images accept different files.
    upload.remove();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      try {
        const result = await createItem({
          type: type.name,
          ...toItemInput(values, fields),
          ...(upload.state.status === "done" && {
            file: { key: upload.state.key, name: upload.state.file.name },
          }),
        });
        if (result.success) {
          toast.success("Item created");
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
          {isFileItemTypeName(type.name) && (
            <FileUpload
              typeName={type.name}
              upload={upload}
              errors={errors.file}
              disabled={pending}
              onChange={() => setErrors((prev) => ({ ...prev, file: undefined }))}
            />
          )}
          <ItemFormFields
            fields={fields}
            values={values}
            errors={errors}
            onChange={(changes) => setValues((prev) => ({ ...prev, ...changes }))}
            disabled={pending}
          />
        </fieldset>
      </div>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />} disabled={pending}>
          Cancel
        </DialogClose>
        <Button type="submit" disabled={pending || !values.title.trim() || upload.state.status === "uploading"}>
          {pending ? "Creating…" : "Create item"}
        </Button>
      </DialogFooter>
    </form>
  );
}
