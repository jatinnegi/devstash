"use client";

import Image from "next/image";
import { useState } from "react";

import { cn } from "@/lib/utils";

interface ImagePreviewProps {
  src: string;
  alt: string;
  className?: string;
  imageClassName?: string;
}

export function ImagePreview({ src, alt, className, imageClassName }: ImagePreviewProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  return (
    <div
      className={cn(
        "relative flex h-56 items-center justify-center overflow-hidden rounded-lg border bg-muted",
        className,
      )}
    >
      {failedSrc === src ? (
        <p className="text-sm text-muted-foreground">This image can&apos;t be shown.</p>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          // The image optimizer has no session, so it can't load a private image.
          unoptimized
          className={cn("object-contain", imageClassName)}
          onError={() => setFailedSrc(src)}
        />
      )}
    </div>
  );
}
