"use client";

import { useTheme } from "next-themes";

import { useHydrated } from "@/hooks/useHydrated";

// Match --background in globals.css.
const LIGHT_COLOR = "#fafafa";
const DARK_COLOR = "#0a0a0a";

// Colors the browser's own UI, such as the address bar on phones. React moves the tags to <head>.
export function BrowserThemeColor() {
  const { theme } = useTheme();
  const hydrated = useHydrated();

  if (hydrated && (theme === "light" || theme === "dark")) {
    return <meta name="theme-color" content={theme === "dark" ? DARK_COLOR : LIGHT_COLOR} />;
  }
  return (
    <>
      <meta name="theme-color" media="(prefers-color-scheme: light)" content={LIGHT_COLOR} />
      <meta name="theme-color" media="(prefers-color-scheme: dark)" content={DARK_COLOR} />
    </>
  );
}
