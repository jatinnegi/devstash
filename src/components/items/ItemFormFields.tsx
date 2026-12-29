import { FormField } from "@/components/auth/FormField";
import { CodeEditorField } from "@/components/editor/CodeEditorField";
import type { ItemFormErrors, ItemFormValues } from "@/components/items/item-form";
import { TextareaField } from "@/components/items/TextareaField";
import type { ItemTypeFields } from "@/lib/item-types";

interface ItemFormFieldsProps {
  fields: ItemTypeFields;
  values: ItemFormValues;
  errors: ItemFormErrors;
  onChange: (name: keyof ItemFormValues, value: string) => void;
  // The form's fieldset disables the other inputs, but not the code editor.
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
  function getFieldProps(name: keyof ItemFormValues) {
    return {
      name,
      value: values[name],
      errors: errors[name],
      onChange: (event: { target: { value: string } }) => onChange(name, event.target.value),
    };
  }

  return (
    <>
      <FormField label="Title" autoFocus={autoFocusTitle} required {...getFieldProps("title")} />
      <TextareaField label="Description" {...getFieldProps("description")} />
      {fields.url && <FormField label="URL" type="url" required {...getFieldProps("url")} />}
      {fields.content && !fields.language && (
        <TextareaField
          label="Content"
          required
          className="min-h-48 font-mono text-xs md:text-xs"
          {...getFieldProps("content")}
        />
      )}
      {fields.content && fields.language && (
        <CodeEditorField
          label="Content"
          value={values.content}
          language={values.language}
          errors={errors.content}
          disabled={disabled}
          onChange={(value) => onChange("content", value)}
        />
      )}
      {fields.language && <FormField label="Language" {...getFieldProps("language")} />}
      <FormField
        label="Tags"
        placeholder="react, hooks"
        after={<p className="text-xs text-muted-foreground">Separate tags with commas.</p>}
        {...getFieldProps("tags")}
      />
    </>
  );
}
