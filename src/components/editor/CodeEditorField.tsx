import { useId } from "react";

import { CodeEditor } from "@/components/editor/CodeEditor";

interface CodeEditorFieldProps {
  label: string;
  value: string;
  language: string;
  errors?: string[];
  disabled?: boolean;
  onChange: (value: string) => void;
}

// The code editor version of `TextareaField`.
export function CodeEditorField({ label, errors, ...editorProps }: CodeEditorFieldProps) {
  const errorId = useId();
  const error = errors?.[0];

  return (
    <div className="grid min-w-0 gap-2">
      {/* Styled like `Label`, which only works for form controls. The editor has its own label. */}
      <span aria-hidden className="text-sm leading-none font-medium select-none">
        {label}
      </span>
      <CodeEditor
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
