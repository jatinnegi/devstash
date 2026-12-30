// Preferences for the code editor, saved per user in `User.editorPreferences`.

export const EDITOR_FONT_SIZES = [12, 13, 14, 16, 18, 20] as const;
export const EDITOR_TAB_SIZES = [2, 4, 8] as const;
export const EDITOR_THEMES = [
  "auto",
  "vs",
  "vs-dark",
  "github-light",
  "github-dark",
  "solarized-light",
  "solarized-dark",
] as const;

export type EditorFontSize = (typeof EDITOR_FONT_SIZES)[number];
export type EditorTabSize = (typeof EDITOR_TAB_SIZES)[number];
// The user's choice. "auto" follows the app's light or dark mode.
export type EditorTheme = (typeof EDITOR_THEMES)[number];
// A theme the editor can show.
export type EditorColorTheme = Exclude<EditorTheme, "auto">;

export type EditorPreferences = {
  fontSize: EditorFontSize;
  tabSize: EditorTabSize;
  wordWrap: boolean;
  minimap: boolean;
  theme: EditorTheme;
};

export const DEFAULT_EDITOR_PREFERENCES: EditorPreferences = {
  fontSize: 12,
  tabSize: 2,
  wordWrap: true,
  minimap: false,
  theme: "auto",
};

const COLOR_THEME_MODES: Record<EditorColorTheme, "light" | "dark"> = {
  vs: "light",
  "vs-dark": "dark",
  "github-light": "light",
  "github-dark": "dark",
  "solarized-light": "light",
  "solarized-dark": "dark",
};

export function resolveEditorTheme(theme: EditorTheme, appIsDark: boolean): EditorColorTheme {
  if (theme === "auto") {
    return appIsDark ? "vs-dark" : "vs";
  }
  return theme;
}

// Undefined for "auto", which uses the app's own mode.
export function getEditorThemeMode(theme: EditorTheme): "light" | "dark" | undefined {
  return theme === "auto" ? undefined : COLOR_THEME_MODES[theme];
}
