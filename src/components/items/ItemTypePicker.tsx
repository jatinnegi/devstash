import { useId } from "react";

import { TypeIcon } from "@/components/shared/TypeIcon";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { CREATABLE_ITEM_TYPES, type CreatableItemType } from "@/lib/item-types";

interface ItemTypePickerProps {
  value: CreatableItemType;
  onChange: (type: CreatableItemType) => void;
}

export function ItemTypePicker({ value, onChange }: ItemTypePickerProps) {
  const labelId = useId();

  function handleValueChange([name]: string[]) {
    // Empty when the selected type is clicked again: an item always has a type.
    const type = CREATABLE_ITEM_TYPES.find((option) => option.name === name);
    if (type) {
      onChange(type);
    }
  }

  return (
    <div className="grid gap-2">
      <span id={labelId} className="text-sm leading-none font-medium">
        Type
      </span>
      <ToggleGroup
        aria-labelledby={labelId}
        variant="outline"
        value={[value.name]}
        onValueChange={handleValueChange}
        className="w-full flex-wrap"
      >
        {CREATABLE_ITEM_TYPES.map((type) => (
          <ToggleGroupItem
            key={type.name}
            value={type.name}
            className="capitalize aria-pressed:border-ring"
          >
            <TypeIcon icon={type.icon} color={type.color} />
            {type.name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
