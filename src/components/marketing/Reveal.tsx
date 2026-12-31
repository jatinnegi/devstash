"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

interface RevealProps {
  children: ReactNode;
  className?: string;
}

// Fades its content in when it is scrolled into view. The content is only hidden after this has
// loaded and only below the screen, so it's visible without JavaScript and never disappears while
// someone is reading it. While hidden, children can use `group-data-waiting/reveal`.
export function Reveal({ children, className }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [waiting, setWaiting] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    // The first call comes right away, the next one when the element enters the screen.
    const observer = new IntersectionObserver(
      ([entry]) => {
        const reached = entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight;
        setWaiting(!reached);
        if (reached) observer.disconnect();
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-waiting={waiting || undefined}
      className={cn(
        "group/reveal transition-[opacity,translate] duration-600 ease-out motion-safe:data-waiting:translate-y-6 motion-safe:data-waiting:opacity-0",
        className,
      )}
    >
      {children}
    </div>
  );
}
