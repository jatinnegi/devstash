import * as z from "zod";

import {
  DEFAULT_EDITOR_PREFERENCES,
  EDITOR_FONT_SIZES,
  EDITOR_TAB_SIZES,
  EDITOR_THEMES,
  type EditorPreferences,
} from "@/lib/editor-preferences";

export const editorPreferencesSchema = z.object({
  fontSize: z.literal(EDITOR_FONT_SIZES),
  tabSize: z.literal(EDITOR_TAB_SIZES),
  wordWrap: z.boolean(),
  minimap: z.boolean(),
  theme: z.enum(EDITOR_THEMES),
});

const { shape } = editorPreferencesSchema;

const savedPreferencesSchema = z
  .object({
    fontSize: shape.fontSize.catch(DEFAULT_EDITOR_PREFERENCES.fontSize),
    tabSize: shape.tabSize.catch(DEFAULT_EDITOR_PREFERENCES.tabSize),
    wordWrap: shape.wordWrap.catch(DEFAULT_EDITOR_PREFERENCES.wordWrap),
    minimap: shape.minimap.catch(DEFAULT_EDITOR_PREFERENCES.minimap),
    theme: shape.theme.catch(DEFAULT_EDITOR_PREFERENCES.theme),
  })
  .catch(DEFAULT_EDITOR_PREFERENCES);

// Reads the JSON column, which is null until the user changes a preference. A value that is missing
// or no longer offered falls back to its default, without losing the others.
export function parseSavedEditorPreferences(value: unknown): EditorPreferences {
  return savedPreferencesSchema.parse(value);
}
