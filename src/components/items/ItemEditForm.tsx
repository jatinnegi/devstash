"use client";

import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";

import { updateItem, type UpdateItemFieldErrors } from "@/actions/items";
import { FormField } from "@/components/auth/FormField";
import { ItemDrawerHeader } from "@/components/items/ItemDrawerHeader";
import { ItemMetadata } from "@/components/items/ItemMetadata";
import { TextareaField } from "@/components/items/TextareaField";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { getItemTypeFields } from "@/lib/item-types";
import { formatTags, parseTags } from "@/lib/tags";
import type { ItemDetail } from "@/types/items";

interface ItemEditFormProps {
  item: ItemDetail;
  onCancel: () => void;
  onSaved: (item: ItemDetail) => void;
}

function getInitialValues(item: ItemDetail) {
  return {
    title: item.title,
    description: item.description,
    content: item.content ?? "",
    language: item.language ?? "",
    url: item.url ?? "",
    tags: formatTags(item.tags),
  };
}

// Replaces the drawer's action bar and details while editing. The server validates the values.
export function ItemEditForm({ item, onCancel, onSaved }: ItemEditFormProps) {
  const [values, setValues] = useState(() => getInitialValues(item));
  const [fieldErrors, setFieldErrors] = useState<UpdateItemFieldErrors>({});
  const [pending, startTransition] = useTransition();

  const fields = getItemTypeFields({
    contentType: item.contentType,
    typeName: item.itemType.name,
  });

  function getFieldProps(name: keyof typeof values) {
    return {
      name,
      value: values[name],
      errors: fieldErrors[name],
      onChange: (event: { target: { value: string } }) => {
        const { value } = event.target;
        setValues((prev) => ({ ...prev, [name]: value }));
      },
    };
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      try {
        const result = await updateItem(item.id, {
          title: values.title,
          description: values.description,
          tags: parseTags(values.tags),
          ...(fields.content && { content: values.content }),
          ...(fields.language && { language: values.language }),
          ...(fields.url && { url: values.url.trim() || null }),
        });
        if (result.success) {
          toast.success("Item saved");
          onSaved(result.data);
        } else {
          setFieldErrors(result.fieldErrors ?? {});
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
          <FormField label="Title" autoFocus required {...getFieldProps("title")} />
          <TextareaField label="Description" {...getFieldProps("description")} />
          {fields.url && (
            <FormField label="URL" type="url" required {...getFieldProps("url")} />
          )}
          {fields.content && (
            <TextareaField
              label="Content"
              required
              spellCheck={!fields.language}
              className="min-h-48 font-mono text-xs md:text-xs"
              {...getFieldProps("content")}
            />
          )}
          {fields.language && <FormField label="Language" {...getFieldProps("language")} />}
          <FormField
            label="Tags"
            placeholder="react, hooks"
            after={<p className="text-xs text-muted-foreground">Separate tags with commas.</p>}
            {...getFieldProps("tags")}
          />
        </fieldset>

        <Separator />

        <ItemMetadata item={item} />
      </div>
    </form>
  );
}
