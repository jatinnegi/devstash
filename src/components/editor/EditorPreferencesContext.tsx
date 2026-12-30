"use client";

import { createContext, use, useState, type ReactNode } from "react";

import { DEFAULT_EDITOR_PREFERENCES, type EditorPreferences } from "@/lib/editor-preferences";

type PreferencesPromise = Promise<EditorPreferences | null>;

interface EditorPreferencesContextValue {
  preferencesPromise: PreferencesPromise;
  // Saved since the app layout loaded the preferences.
  changedPreferences: EditorPreferences | null;
  setPreferences: (preferences: EditorPreferences) => void;
}

const EditorPreferencesContext = createContext<EditorPreferencesContextValue | null>(null);

interface EditorPreferencesProviderProps {
  preferencesPromise: PreferencesPromise;
  children: ReactNode;
}

// Shares the user's editor preferences with the code editors and the settings page.
export function EditorPreferencesProvider({
  preferencesPromise,
  children,
}: EditorPreferencesProviderProps) {
  // Kept with the promise it replaces: `router.refresh()` or another user signing in brings a new
  // promise, which already has the latest preferences.
  const [changed, setChanged] = useState<{
    promise: PreferencesPromise;
    preferences: EditorPreferences;
  } | null>(null);

  return (
    <EditorPreferencesContext
      value={{
        preferencesPromise,
        changedPreferences: changed?.promise === preferencesPromise ? changed.preferences : null,
        setPreferences: (preferences) => setChanged({ promise: preferencesPromise, preferences }),
      }}
    >
      {children}
    </EditorPreferencesContext>
  );
}

// Suspends until the preferences have loaded. If they couldn't be loaded, the editors use the
// defaults and `loadFailed` is true.
export function useEditorPreferences() {
  const context = use(EditorPreferencesContext);
  if (!context) {
    throw new Error("useEditorPreferences must be used within an EditorPreferencesProvider");
  }
  const { preferencesPromise, changedPreferences, setPreferences } = context;
  const saved = changedPreferences ?? use(preferencesPromise);

  return {
    preferences: saved ?? DEFAULT_EDITOR_PREFERENCES,
    loadFailed: saved === null,
    // Only changes what the app shows; the server action saves it.
    setPreferences,
  };
}
