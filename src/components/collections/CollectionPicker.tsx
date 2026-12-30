"use client";

import { Suspense, useId } from "react";

import { useCollectionOptions } from "@/components/collections/CollectionOptionsProvider";
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  useComboboxAnchor,
} from "@/components/ui/combobox";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import type { CollectionSummary } from "@/types/collections";

interface CollectionPickerProps {
  value: CollectionSummary[];
  errors?: string[];
  disabled: boolean;
  onChange: (value: CollectionSummary[]) => void;
}

// Form field for choosing any number of the user's collections.
export function CollectionPicker({ errors, ...props }: CollectionPickerProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const error = errors?.[0];

  return (
    <div className="grid min-w-0 grid-cols-1 gap-2">
      <Label htmlFor={id}>Collections</Label>
      <Suspense fallback={<Skeleton className="h-8 w-full rounded-lg" />}>
        <CollectionCombobox id={id} errorId={error ? errorId : undefined} {...props} />
      </Suspense>
      {error && (
        <p id={errorId} className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

interface CollectionComboboxProps extends Omit<CollectionPickerProps, "errors"> {
  id: string;
  // Set when the field has an error.
  errorId?: string;
}

function CollectionCombobox({ id, errorId, value, disabled, onChange }: CollectionComboboxProps) {
  const options = useCollectionOptions();
  const anchor = useComboboxAnchor();

  if (!options) {
    return (
      <p className="text-sm text-muted-foreground">
        Couldn&apos;t load your collections. Reload the page to choose some.
      </p>
    );
  }
  if (options.length === 0 && value.length === 0) {
    return <p className="text-sm text-muted-foreground">You don&apos;t have any collections yet.</p>;
  }

  return (
    <Combobox
      items={options}
      multiple
      autoHighlight
      value={value}
      onValueChange={onChange}
      itemToStringLabel={(collection: CollectionSummary) => collection.name}
      isItemEqualToValue={(a: CollectionSummary, b: CollectionSummary) => a.id === b.id}
      disabled={disabled}
    >
      <ComboboxChips ref={anchor} aria-label={value.length > 0 ? "Selected collections" : undefined}>
        {value.map(({ id: collectionId, name }) => (
          <ComboboxChip
            key={collectionId}
            className="max-w-full"
            aria-label={name}
            aria-description="Press Backspace or Delete to remove"
          >
            <span className="truncate">{name}</span>
          </ComboboxChip>
        ))}
        <ComboboxChipsInput
          id={id}
          placeholder={value.length > 0 ? undefined : "Add to collections"}
          aria-invalid={errorId ? true : undefined}
          aria-describedby={errorId}
        />
      </ComboboxChips>
      <ComboboxContent anchor={anchor}>
        <ComboboxEmpty>No collections found.</ComboboxEmpty>
        <ComboboxList>
          {(collection: CollectionSummary) => (
            <ComboboxItem key={collection.id} value={collection}>
              <span className="truncate">{collection.name}</span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
