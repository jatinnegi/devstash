"use client";

import { Copy } from "lucide-react";
import { Suspense, useEffect, useState, type ComponentType } from "react";

import { useEditorPreferences } from "@/components/editor/EditorPreferencesContext";
import type { MonacoEditorProps } from "@/components/editor/MonacoEditor";
import { copyToClipboard } from "@/components/shared/copy-to-clipboard";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_EDITOR_PREFERENCES,
  getEditorThemeMode,
  type EditorFontSize,
  type EditorPreferences,
} from "@/lib/editor-preferences";
import { cn } from "@/lib/utils";

// For the text shown while Monaco loads.
const FONT_SIZE_CLASSES: Record<EditorFontSize, string> = {
  12: "text-xs",
  13: "text-[13px]",
  14: "text-sm",
  16: "text-base",
  18: "text-lg",
  20: "text-xl",
};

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
export function CodeEditor(props: CodeEditorProps) {
  return (
    <Suspense
      fallback={
        <CodeWindow {...props} preferences={DEFAULT_EDITOR_PREFERENCES} Editor={null} failed={false} />
      }
    >
      <PreferredCodeEditor {...props} />
    </Suspense>
  );
}

// Suspends until the user's preferences have loaded.
function PreferredCodeEditor(props: CodeEditorProps) {
  const { preferences } = useEditorPreferences();
  return <CodeWindow {...props} preferences={preferences} {...useMonacoEditor()} />;
}

interface CodeWindowProps extends CodeEditorProps {
  preferences: EditorPreferences;
  // Null until Monaco has loaded.
  Editor: ComponentType<MonacoEditorProps> | null;
  failed: boolean;
}

function CodeWindow({
  value,
  language,
  label,
  onChange,
  disabled = false,
  invalid = false,
  describedBy,
  preferences,
  Editor,
  failed,
}: CodeWindowProps) {
  const readOnly = !onChange || disabled;

  return (
    <div
      role="group"
      aria-label={label}
      aria-describedby={describedBy}
      // The frame has the colors of the chosen theme (see globals.css).
      data-editor-theme={preferences.theme}
      className={cn(
        getEditorThemeMode(preferences.theme),
        "flex max-h-100 min-w-0 flex-col overflow-hidden rounded-lg border bg-card text-card-foreground transition-colors",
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
          preferences={preferences}
          onChange={onChange}
        />
      ) : (
        // Shows the code while Monaco loads. If it can't load, the code can still be edited here.
        <textarea
          aria-label={label}
          value={value}
          readOnly={readOnly || !failed}
          onChange={(event) => onChange?.(event.target.value)}
          wrap={preferences.wordWrap ? "soft" : "off"}
          spellCheck={false}
          className={cn(
            "field-sizing-content min-h-0 grow resize-none bg-transparent py-3 pr-3 pl-12 font-mono outline-none",
            FONT_SIZE_CLASSES[preferences.fontSize],
            // The same as in Monaco.
            "leading-[calc(5/3)]",
          )}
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
