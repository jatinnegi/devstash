import type { UpdateItemFieldErrors } from "@/actions/items";
import type { ItemTypeFields } from "@/lib/item-types";
import { formatTags, parseTags } from "@/lib/tags";
import type { CollectionSummary } from "@/types/collections";
import type { ItemDetail } from "@/types/items";

// What the user typed, for both creating and editing an item.
export interface ItemFormValues {
  title: string;
  description: string;
  content: string;
  language: string;
  url: string;
  tags: string;
  collections: CollectionSummary[];
}

export type ItemFormErrors = UpdateItemFieldErrors;

export const EMPTY_ITEM_FORM: ItemFormValues = {
  title: "",
  description: "",
  content: "",
  language: "",
  url: "",
  tags: "",
  collections: [],
};

export function getItemFormValues(item: ItemDetail): ItemFormValues {
  return {
    title: item.title,
    description: item.description,
    content: item.content ?? "",
    language: item.language ?? "",
    url: item.url ?? "",
    tags: formatTags(item.tags),
    collections: item.collections,
  };
}

// The values to send to the server action, without fields the item's type doesn't have.
export function toItemInput(values: ItemFormValues, fields: ItemTypeFields) {
  return {
    title: values.title,
    description: values.description,
    tags: parseTags(values.tags),
    collectionIds: values.collections.map(({ id }) => id),
    ...(fields.content && { content: values.content }),
    ...(fields.language && { language: values.language }),
    ...(fields.url && { url: values.url.trim() || null }),
  };
}
