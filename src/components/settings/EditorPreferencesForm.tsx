"use client";

import { startTransition, useId, useOptimistic, type ReactNode } from "react";
import { toast } from "sonner";

import { updateEditorPreferences } from "@/actions/editor-preferences";
import { useEditorPreferences } from "@/components/editor/EditorPreferencesContext";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  EDITOR_FONT_SIZES,
  EDITOR_TAB_SIZES,
  EDITOR_THEMES,
  type EditorPreferences,
  type EditorTheme,
} from "@/lib/editor-preferences";

const THEME_LABELS: Record<EditorTheme, string> = {
  auto: "Auto",
  vs: "VS Light",
  "vs-dark": "VS Dark",
  "github-light": "GitHub Light",
  "github-dark": "GitHub Dark",
  "solarized-light": "Solarized Light",
  "solarized-dark": "Solarized Dark",
};

const FONT_SIZE_OPTIONS = EDITOR_FONT_SIZES.map((value) => ({ value, label: `${value} px` }));
const TAB_SIZE_OPTIONS = EDITOR_TAB_SIZES.map((value) => ({ value, label: `${value} spaces` }));
const THEME_OPTIONS = EDITOR_THEMES.map((value) => ({ value, label: THEME_LABELS[value] }));

// One toast for quick changes in a row, instead of a stack.
const TOAST_ID = "editor-preferences";

// Every change is saved right away.
export function EditorPreferencesForm() {
  const { preferences: saved, loadFailed, setPreferences } = useEditorPreferences();
  // Shows a change while it is being saved, and goes back to the saved value if that fails.
  const [preferences, setOptimisticPreferences] = useOptimistic(saved);

  function change(changes: Partial<EditorPreferences>) {
    const next = { ...preferences, ...changes };
    startTransition(async () => {
      setOptimisticPreferences(next);
      try {
        const result = await updateEditorPreferences(next);
        if (!result.success) {
          toast.error(result.error, { id: TOAST_ID });
          return;
        }
        startTransition(() => setPreferences(result.data));
        toast.success("Editor preferences saved", { id: TOAST_ID });
      } catch {
        toast.error("Could not save your preferences. Please try again.", { id: TOAST_ID });
      }
    });
  }

  // Saving would replace the user's preferences with the defaults.
  if (loadFailed) {
    return (
      <p className="text-sm text-muted-foreground">
        Your editor preferences couldn&apos;t be loaded. Reload the page to change them.
      </p>
    );
  }

  return (
    <Card className="gap-0 divide-y py-0">
      <SelectRow
        label="Theme"
        description="Auto follows the light or dark mode of DevStash."
        options={THEME_OPTIONS}
        value={preferences.theme}
        onChange={(theme) => change({ theme })}
      />
      <SelectRow
        label="Font size"
        options={FONT_SIZE_OPTIONS}
        value={preferences.fontSize}
        onChange={(fontSize) => change({ fontSize })}
      />
      <SelectRow
        label="Tab size"
        description="Code that is already indented with spaces keeps its own indentation."
        options={TAB_SIZE_OPTIONS}
        value={preferences.tabSize}
        onChange={(tabSize) => change({ tabSize })}
      />
      <SwitchRow
        label="Word wrap"
        description="Continue long lines on the next line instead of scrolling sideways."
        checked={preferences.wordWrap}
        onChange={(wordWrap) => change({ wordWrap })}
      />
      <SwitchRow
        label="Minimap"
        description="Show a small overview of the code next to it."
        checked={preferences.minimap}
        onChange={(minimap) => change({ minimap })}
      />
    </Card>
  );
}

interface PreferenceRowProps {
  id: string;
  label: string;
  description?: string;
  children: ReactNode;
}

function PreferenceRow({ id, label, description, children }: PreferenceRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-4">
      <div className="flex min-w-0 flex-col gap-1.5">
        <Label htmlFor={id}>{label}</Label>
        {description && (
          <p id={`${id}-description`} className="text-sm text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}

interface SelectRowProps<T extends string | number> {
  label: string;
  description?: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

function SelectRow<T extends string | number>({
  label,
  description,
  options,
  value,
  onChange,
}: SelectRowProps<T>) {
  const id = useId();

  return (
    <PreferenceRow id={id} label={label} description={description}>
      <Select
        items={options}
        value={value}
        onValueChange={(nextValue: T | null) => {
          // Also called when the selected option is chosen again.
          if (nextValue !== null && nextValue !== value) {
            onChange(nextValue);
          }
        }}
      >
        <SelectTrigger
          id={id}
          aria-describedby={description ? `${id}-description` : undefined}
          className="w-36 shrink-0 sm:w-40"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </PreferenceRow>
  );
}

interface SwitchRowProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function SwitchRow({ label, description, checked, onChange }: SwitchRowProps) {
  const id = useId();

  return (
    <PreferenceRow id={id} label={label} description={description}>
      <Switch
        id={id}
        aria-describedby={`${id}-description`}
        checked={checked}
        onCheckedChange={(nextChecked) => onChange(nextChecked)}
      />
    </PreferenceRow>
  );
}
