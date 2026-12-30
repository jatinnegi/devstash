import { describe, expect, it } from "vitest";

import { DEFAULT_EDITOR_PREFERENCES, type EditorPreferences } from "@/lib/editor-preferences";
import {
  editorPreferencesSchema,
  parseSavedEditorPreferences,
} from "@/lib/validations/editor-preferences";

const PREFERENCES: EditorPreferences = {
  fontSize: 16,
  tabSize: 4,
  wordWrap: false,
  minimap: true,
  theme: "github-dark",
};

describe("editorPreferencesSchema", () => {
  it("accepts offered values", () => {
    expect(editorPreferencesSchema.parse(PREFERENCES)).toEqual(PREFERENCES);
    expect(editorPreferencesSchema.safeParse(DEFAULT_EDITOR_PREFERENCES).success).toBe(true);
  });

  it.each([
    { fontSize: 15 },
    { fontSize: "16" },
    { tabSize: 3 },
    { wordWrap: "on" },
    { minimap: null },
    { theme: "monokai" },
    { theme: undefined },
  ])("rejects %j", (change) => {
    expect(editorPreferencesSchema.safeParse({ ...PREFERENCES, ...change }).success).toBe(false);
  });
});

describe("parseSavedEditorPreferences", () => {
  it("returns saved preferences", () => {
    expect(parseSavedEditorPreferences(PREFERENCES)).toEqual(PREFERENCES);
  });

  it.each([null, undefined, "text", 5, []])("returns the defaults for %j", (value) => {
    expect(parseSavedEditorPreferences(value)).toEqual(DEFAULT_EDITOR_PREFERENCES);
  });

  it("only replaces missing and invalid values", () => {
    expect(parseSavedEditorPreferences({ fontSize: 18, theme: "monokai", old: true })).toEqual({
      ...DEFAULT_EDITOR_PREFERENCES,
      fontSize: 18,
    });
  });
});
