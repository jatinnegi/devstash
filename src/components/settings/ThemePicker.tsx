"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useHydrated } from "@/hooks/useHydrated";

const THEME_OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

export function ThemePicker() {
  const { theme, setTheme } = useTheme();
  // The saved theme is only known in the browser.
  const hydrated = useHydrated();

  function handleValueChange([value]: string[]) {
    // Empty when the selected theme is clicked again: one is always selected.
    if (value) {
      setTheme(value);
    }
  }

  return (
    <ToggleGroup
      aria-label="Theme"
      variant="outline"
      value={hydrated && theme ? [theme] : []}
      onValueChange={handleValueChange}
    >
      {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
        <ToggleGroupItem key={value} value={value} className="aria-pressed:border-ring">
          <Icon />
          {label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
