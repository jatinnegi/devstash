"use client";

import Image from "next/image";
import { useState } from "react";

interface ImagePreviewProps {
  src: string;
  alt: string;
}

export function ImagePreview({ src, alt }: ImagePreviewProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  return (
    <div className="relative flex h-56 items-center justify-center overflow-hidden rounded-lg border bg-muted">
      {failedSrc === src ? (
        <p className="text-sm text-muted-foreground">This image can&apos;t be shown.</p>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          // The image optimizer has no session, so it can't load a private image.
          unoptimized
          className="object-contain"
          onError={() => setFailedSrc(src)}
        />
      )}
    </div>
  );
}
