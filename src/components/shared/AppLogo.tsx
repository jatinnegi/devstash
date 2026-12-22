import { Layers } from "lucide-react";

interface AppLogoProps {
  showName?: boolean;
}

export function AppLogo({ showName = true }: AppLogoProps) {
  return (
    <>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-indigo-500 to-violet-500 text-white">
        <Layers className="size-4" />
      </span>
      {showName && <span className="text-lg font-semibold tracking-tight">DevStash</span>}
    </>
  );
}
