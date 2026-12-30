"use client";

import { useTheme } from "next-themes";
import { useEffect, useEffectEvent, useRef } from "react";

import { editor, languages, setEditorTheme } from "@/components/editor/monaco";
import { findEditorLanguage } from "@/lib/code-language";
import { resolveEditorTheme, type EditorPreferences } from "@/lib/editor-preferences";

export interface MonacoEditorProps {
  value: string;
  language: string | null;
  label: string;
  readOnly: boolean;
  preferences: EditorPreferences;
  onChange?: (value: string) => void;
}

const EDITOR_OPTIONS: editor.IStandaloneEditorConstructionOptions = {
  automaticLayout: true,
  // The variable, because the font's generated name is only known to next/font.
  fontFamily: "var(--font-geist-mono)",
  // Times the font size: 20px for the default of 12px.
  lineHeight: 5 / 3,
  padding: { top: 12, bottom: 12 },
  lineNumbersMinChars: 3,
  stickyScroll: { enabled: false },
  scrollBeyondLastLine: false,
  hideCursorInOverviewRuler: true,
  overviewRulerBorder: false,
  // Native menu, because Monaco's is not part of the loaded features.
  contextmenu: false,
  // No code completion: it needs a web worker and only knows the words in the snippet.
  quickSuggestions: false,
  wordBasedSuggestions: "off",
  occurrencesHighlight: "off",
  scrollbar: {
    verticalScrollbarSize: 10,
    horizontalScrollbarSize: 10,
    useShadows: false,
    // Lets the drawer or dialog scroll when the editor can't scroll any further.
    alwaysConsumeMouseWheel: false,
  },
};

function getPreferenceOptions({ fontSize, tabSize, wordWrap, minimap }: EditorPreferences) {
  return {
    fontSize,
    // Used for new code and tab characters. Monaco detects the indentation of existing code.
    tabSize,
    wordWrap: wordWrap ? "on" : "off",
    minimap: { enabled: minimap },
    // Covers the strip next to the minimap, where long lines would show through.
    overviewRulerLanes: minimap ? 1 : 0,
  } satisfies editor.IStandaloneEditorConstructionOptions;
}

// The editor itself, without its frame. As tall as its content; the parent limits the height.
export function MonacoEditor({
  value,
  language,
  label,
  readOnly,
  preferences,
  onChange,
}: MonacoEditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<editor.IStandaloneCodeEditor>(null);
  const { resolvedTheme } = useTheme();

  const createEditor = useEffectEvent((host: HTMLElement) =>
    editor.create(host, { ...EDITOR_OPTIONS, ...getPreferenceOptions(preferences), value }),
  );
  const handleChange = useEffectEvent((nextValue: string) => {
    if (nextValue !== value) {
      onChange?.(nextValue);
    }
  });

  // Before the editor is created, so it never shows in the other theme first.
  useEffect(() => {
    setEditorTheme(resolveEditorTheme(preferences.theme, resolvedTheme === "dark"));
  }, [preferences.theme, resolvedTheme]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) {
      return;
    }

    const instance = createEditor(host);
    const syncHeight = () => {
      host.style.height = `${instance.getContentHeight()}px`;
    };
    instance.onDidContentSizeChange(syncHeight);
    instance.onDidChangeModelContent(() => handleChange(instance.getValue()));
    syncHeight();
    editorRef.current = instance;

    return () => {
      editorRef.current = null;
      instance.getModel()?.dispose();
      instance.dispose();
    };
  }, []);

  useEffect(() => {
    const instance = editorRef.current;
    if (instance && instance.getValue() !== value) {
      instance.setValue(value);
    }
  }, [value]);

  useEffect(() => {
    const model = editorRef.current?.getModel();
    if (model) {
      editor.setModelLanguage(model, findEditorLanguage(language, languages.getLanguages()));
    }
  }, [language]);

  useEffect(() => {
    editorRef.current?.updateOptions({
      ariaLabel: label,
      readOnly,
      domReadOnly: readOnly,
      // Tab moves to the next control instead of being swallowed.
      tabFocusMode: readOnly,
      renderLineHighlight: readOnly ? "none" : "line",
    });
  }, [label, readOnly]);

  useEffect(() => {
    editorRef.current?.updateOptions(getPreferenceOptions(preferences));
  }, [preferences]);

  return <div ref={hostRef} className="min-h-0 grow [&_.slider]:rounded-full" />;
}
