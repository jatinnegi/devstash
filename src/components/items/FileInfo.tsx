import { File } from "lucide-react";

import { formatFileSize } from "@/lib/file-types";

interface FileInfoProps {
  name: string;
  size: number | null;
}

export function FileInfo({ name, size }: FileInfoProps) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
        <File className="size-4 text-muted-foreground" />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium break-all">{name}</p>
        {size !== null && <p className="text-xs text-muted-foreground">{formatFileSize(size)}</p>}
      </div>
    </div>
  );
}
