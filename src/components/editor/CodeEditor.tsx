"use client";

import { Copy } from "lucide-react";
import { useEffect, useState, type ComponentType } from "react";

import type { MonacoEditorProps } from "@/components/editor/MonacoEditor";
import { copyToClipboard } from "@/components/shared/copy-to-clipboard";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CodeEditorProps {
  value: string;
  language: string | null;
  // Read by screen readers.
  label: string;
  // Without it, the editor is read-only.
  onChange?: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
}

// Code in a macOS-style window, for viewing and editing. As tall as the code, up to 400px.
export function CodeEditor({
  value,
  language,
  label,
  onChange,
  disabled = false,
  invalid = false,
  describedBy,
}: CodeEditorProps) {
  const { Editor, failed } = useMonacoEditor();
  const readOnly = !onChange || disabled;

  return (
    <div
      role="group"
      aria-label={label}
      aria-describedby={describedBy}
      className={cn(
        "flex max-h-100 min-w-0 flex-col overflow-hidden rounded-lg border bg-card transition-colors",
        onChange && "min-h-48 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50",
        invalid && "border-destructive ring-3 ring-destructive/20",
        disabled && "opacity-50",
      )}
    >
      <CodeEditorHeader value={value} language={language} />
      {Editor ? (
        <Editor
          value={value}
          language={language}
          label={label}
          readOnly={readOnly}
          onChange={onChange}
        />
      ) : (
        // Shows the code while Monaco loads. If it can't load, the code can still be edited here.
        <textarea
          aria-label={label}
          value={value}
          readOnly={readOnly || !failed}
          onChange={(event) => onChange?.(event.target.value)}
          wrap="off"
          spellCheck={false}
          className="field-sizing-content min-h-0 grow resize-none bg-transparent py-3 pr-3 pl-12 font-mono text-xs leading-5 outline-none"
        />
      )}
    </div>
  );
}

function CodeEditorHeader({ value, language }: { value: string; language: string | null }) {
  return (
    <div className="flex h-9 shrink-0 items-center gap-1 border-b bg-muted/50 pr-1 pl-3">
      <div aria-hidden className="mr-auto flex gap-1.5">
        <span className="size-3 rounded-full bg-window-close" />
        <span className="size-3 rounded-full bg-window-minimize" />
        <span className="size-3 rounded-full bg-window-zoom" />
      </div>
      <span className="truncate pl-3 font-mono text-xs text-muted-foreground">
        {language?.trim() || "plain text"}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Copy code"
        title="Copy code"
        disabled={!value}
        onClick={() => copyToClipboard(value)}
      >
        <Copy />
      </Button>
    </div>
  );
}

// Loads Monaco the first time an editor is shown.
function useMonacoEditor() {
  const [Editor, setEditor] = useState<ComponentType<MonacoEditorProps> | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    import("@/components/editor/MonacoEditor")
      .then((module) => active && setEditor(() => module.MonacoEditor))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, []);

  return { Editor, failed };
}
