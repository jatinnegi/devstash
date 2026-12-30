"use client";

import { Copy } from "lucide-react";
import { useEffect, useState } from "react";

import type { MarkdownPreview } from "@/components/editor/MarkdownPreview";
import { copyToClipboard } from "@/components/shared/copy-to-clipboard";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

interface MarkdownEditorProps {
  value: string;
  // Read by screen readers.
  label: string;
  // The ID of the text input, for a visible label.
  id?: string;
  // Without it, only the preview is shown.
  onChange?: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
}

// Markdown with Write and Preview tabs. As tall as the text, up to 400px, like `CodeEditor`.
export function MarkdownEditor({
  value,
  label,
  id,
  onChange,
  disabled = false,
  invalid = false,
  describedBy,
}: MarkdownEditorProps) {
  return (
    <Tabs
      defaultValue={onChange ? "write" : "preview"}
      role="group"
      aria-label={label}
      className={cn(
        "max-h-100 min-w-0 gap-0 overflow-hidden rounded-lg border bg-card transition-colors",
        onChange && "min-h-48 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50",
        invalid && "border-destructive ring-3 ring-destructive/20",
        disabled && "opacity-50",
      )}
    >
      <div className="flex h-9 shrink-0 items-center justify-between border-b bg-muted/50 px-1">
        <TabsList className="bg-transparent group-data-horizontal/tabs:h-7 p-0">
          {onChange && (
            <TabsTrigger value="write" className="px-2 text-xs">
              Write
            </TabsTrigger>
          )}
          <TabsTrigger value="preview" className="px-2 text-xs">
            Preview
          </TabsTrigger>
        </TabsList>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Copy Markdown"
          title="Copy Markdown"
          disabled={!value}
          onClick={() => copyToClipboard(value)}
        >
          <Copy />
        </Button>
      </div>
      {onChange && (
        // Kept mounted so that undo and the cursor position survive a look at the preview.
        <TabsContent value="write" keepMounted tabIndex={-1} className="flex min-h-0 grow flex-col">
          <textarea
            id={id}
            aria-label={label}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            required
            value={value}
            disabled={disabled}
            onChange={(event) => onChange(event.target.value)}
            className="field-sizing-content min-h-0 grow resize-none bg-transparent p-3 font-mono text-xs leading-5 outline-none"
          />
        </TabsContent>
      )}
      <TabsContent
        value="preview"
        className="min-h-0 grow overflow-y-auto p-3 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        {value.trim() ? (
          <LazyMarkdownPreview>{value}</LazyMarkdownPreview>
        ) : (
          <p className="text-muted-foreground">Nothing to preview.</p>
        )}
      </TabsContent>
    </Tabs>
  );
}

// Kept after the first load, so that later previews don't start with the plain text.
let loadedPreview: typeof MarkdownPreview | null = null;

// Loads the Markdown renderer the first time a preview is shown. Until then, or if it can't load,
// this shows the plain text. After a failure, the next preview tries again.
function LazyMarkdownPreview({ children }: { children: string }) {
  const [Preview, setPreview] = useState(() => loadedPreview);

  useEffect(() => {
    let active = true;
    import("@/components/editor/MarkdownPreview")
      .then((module) => {
        loadedPreview = module.MarkdownPreview;
        if (active) setPreview(() => module.MarkdownPreview);
      })
      .catch(() => {
        // The plain text stays.
      });
    return () => {
      active = false;
    };
  }, []);

  return Preview ? (
    <Preview>{children}</Preview>
  ) : (
    <div className="leading-relaxed wrap-break-word whitespace-pre-wrap">{children}</div>
  );
}
