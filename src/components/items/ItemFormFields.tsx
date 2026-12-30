import { FormField } from "@/components/auth/FormField";
import { CollectionPicker } from "@/components/collections/CollectionPicker";
import { CodeEditorField } from "@/components/editor/CodeEditorField";
import { MarkdownEditorField } from "@/components/editor/MarkdownEditorField";
import type { ItemFormErrors, ItemFormValues } from "@/components/items/item-form";
import { TextareaField } from "@/components/items/TextareaField";
import type { ItemTypeFields } from "@/lib/item-types";

interface ItemFormFieldsProps {
  fields: ItemTypeFields;
  values: ItemFormValues;
  errors: ItemFormErrors;
  onChange: (changes: Partial<ItemFormValues>) => void;
  // The form's fieldset disables the other inputs, but not the look of the editors.
  disabled: boolean;
  autoFocusTitle?: boolean;
}

// The inputs for creating or editing an item; its type decides which ones are shown.
export function ItemFormFields({
  fields,
  values,
  errors,
  onChange,
  disabled,
  autoFocusTitle,
}: ItemFormFieldsProps) {
  function getFieldProps(name: Exclude<keyof ItemFormValues, "collections">) {
    return {
      name,
      value: values[name],
      errors: errors[name],
      onChange: (event: { target: { value: string } }) => onChange({ [name]: event.target.value }),
    };
  }

  return (
    <>
      <FormField label="Title" autoFocus={autoFocusTitle} required {...getFieldProps("title")} />
      <TextareaField label="Description" {...getFieldProps("description")} />
      {fields.url && <FormField label="URL" type="url" required {...getFieldProps("url")} />}
      {fields.content && !fields.language && (
        <MarkdownEditorField
          label="Content"
          value={values.content}
          errors={errors.content}
          disabled={disabled}
          onChange={(content) => onChange({ content })}
        />
      )}
      {fields.content && fields.language && (
        <CodeEditorField
          label="Content"
          value={values.content}
          language={values.language}
          errors={errors.content}
          disabled={disabled}
          onChange={(content) => onChange({ content })}
        />
      )}
      {fields.language && <FormField label="Language" {...getFieldProps("language")} />}
      <FormField
        label="Tags"
        placeholder="react, hooks"
        after={<p className="text-xs text-muted-foreground">Separate tags with commas.</p>}
        {...getFieldProps("tags")}
      />
      <CollectionPicker
        value={values.collections}
        errors={errors.collectionIds}
        disabled={disabled}
        onChange={(collections) => onChange({ collections })}
      />
    </>
  );
}
