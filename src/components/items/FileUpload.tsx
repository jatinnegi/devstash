"use client";

import { Upload, X } from "lucide-react";
import { useId, useRef, useState, type DragEvent } from "react";

import { FileInfo } from "@/components/items/FileInfo";
import { ImagePreview } from "@/components/items/ImagePreview";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { FileUploadControls } from "@/hooks/useFileUpload";
import {
  formatFileSize,
  getAcceptedExtensions,
  getExtensionList,
  getMaxFileSize,
  type FileItemTypeName,
} from "@/lib/file-types";
import { cn } from "@/lib/utils";

interface FileUploadProps {
  typeName: FileItemTypeName;
  upload: FileUploadControls;
  // From the server, when creating the item.
  errors?: string[];
  disabled: boolean;
  // When a file is chosen or removed.
  onChange: () => void;
}

export function FileUpload({ typeName, upload, errors, disabled, onChange }: FileUploadProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDraggedOver, setIsDraggedOver] = useState(false);

  const { state } = upload;
  const error = (state.status === "empty" ? state.error : undefined) ?? errors?.[0];

  function handleSelect(file: File | undefined) {
    if (file && !disabled) {
      onChange();
      upload.select(typeName, file);
    }
  }

  function handleRemove() {
    onChange();
    upload.remove();
    // The button is gone, so keyboard users would lose their place.
    inputRef.current?.focus();
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setIsDraggedOver(false);
    handleSelect(event.dataTransfer.files[0]);
  }

  return (
    <div className="grid min-w-0 gap-2">
      <label htmlFor={id} className="text-sm leading-none font-medium select-none">
        {typeName === "image" ? "Image" : "File"}
      </label>
      <div
        onDragOver={(event) => {
          // Without this, the browser opens the file instead of dropping it here.
          event.preventDefault();
          setIsDraggedOver(!disabled);
        }}
        onDragLeave={() => setIsDraggedOver(false)}
        onDrop={handleDrop}
        className={cn(
          "relative rounded-lg border transition-colors has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring/50",
          state.status === "empty" && "border-dashed",
          error && "border-destructive",
          isDraggedOver && "border-ring bg-accent/40",
        )}
      >
        {/* Stays mounted, also to choose another file with the keyboard. */}
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={getAcceptedExtensions(typeName)}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="sr-only"
          onChange={(event) => {
            handleSelect(event.target.files?.[0]);
            // Otherwise choosing the same file again does nothing.
            event.target.value = "";
          }}
        />
        {state.status === "empty" ? (
          <label
            htmlFor={id}
            className="flex cursor-pointer flex-col items-center gap-1.5 px-4 py-8 text-center"
          >
            <Upload className="size-5 text-muted-foreground" />
            <span className="text-sm font-medium">Drop a file here or click to choose one</span>
            <span className="text-xs text-muted-foreground">
              {getExtensionList(typeName)}, up to {formatFileSize(getMaxFileSize(typeName))}
            </span>
          </label>
        ) : (
          <div className="grid gap-3 p-3">
            {typeName === "image" && (
              <ImagePreview src={state.previewUrl} alt={`Preview of ${state.file.name}`} />
            )}
            <div className="flex items-center justify-between gap-3">
              <FileInfo name={state.file.name} size={state.file.size} />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={state.status === "uploading" ? "Cancel upload" : "Remove file"}
                onClick={handleRemove}
              >
                <X />
              </Button>
            </div>
            {state.status === "uploading" && (
              <div className="flex items-center gap-3">
                <Progress value={state.progress} aria-label="Upload progress" className="flex-1" />
                <span className="text-xs text-muted-foreground tabular-nums">
                  {state.progress}%
                </span>
              </div>
            )}
          </div>
        )}
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
