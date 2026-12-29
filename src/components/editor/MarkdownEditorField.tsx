import { useId } from "react";

import { MarkdownEditor } from "@/components/editor/MarkdownEditor";
import { Label } from "@/components/ui/label";

interface MarkdownEditorFieldProps {
  label: string;
  value: string;
  errors?: string[];
  disabled?: boolean;
  onChange: (value: string) => void;
}

// The Markdown editor version of `TextareaField`.
export function MarkdownEditorField({ label, errors, ...editorProps }: MarkdownEditorFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const error = errors?.[0];

  return (
    <div className="grid min-w-0 gap-2">
      <Label htmlFor={id}>{label}</Label>
      <MarkdownEditor
        id={id}
        label={label}
        invalid={Boolean(error)}
        describedBy={error ? errorId : undefined}
        {...editorProps}
      />
      {error && (
        <p id={errorId} className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
