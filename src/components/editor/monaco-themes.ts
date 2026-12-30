import type { editor } from "monaco-editor/editor";

import type { EditorColorTheme } from "@/lib/editor-preferences";

// Transparent, so the editor shows the background of its frame.
const TRANSPARENT = "#00000000";

const FRAME_COLORS: editor.IColors = {
  "editor.background": TRANSPARENT,
  "editorGutter.background": TRANSPARENT,
  "editor.lineHighlightBorder": TRANSPARENT,
  "scrollbar.shadow": TRANSPARENT,
};

const LIGHT_COLORS: editor.IColors = {
  ...FRAME_COLORS,
  "editor.lineHighlightBackground": "#0000000a",
  "scrollbarSlider.background": "#00000026",
  "scrollbarSlider.hoverBackground": "#00000040",
  "scrollbarSlider.activeBackground": "#00000059",
};

const DARK_COLORS: editor.IColors = {
  ...FRAME_COLORS,
  "editor.lineHighlightBackground": "#ffffff0a",
  "scrollbarSlider.background": "#ffffff26",
  "scrollbarSlider.hoverBackground": "#ffffff40",
  "scrollbarSlider.activeBackground": "#ffffff59",
};

interface Palette {
  mode: "light" | "dark";
  // The frame's background (`--card` in globals.css). The minimap and
  // the strip next to it (overview ruler) can't be transparent.
  background: string;
  foreground: string;
  comment: string;
  keyword: string;
  string: string;
  number: string;
  type: string;
  variable: string;
  tag: string;
  attribute: string;
  regexp: string;
  invalid: string;
  lineNumber: string;
  activeLineNumber: string;
  selection: string;
  indentGuide: string;
  // Background of the find box.
  widget: string;
}

function createTheme(palette: Palette): editor.IStandaloneThemeData {
  const dark = palette.mode === "dark";
  const color = (token: string, foreground: string) => ({ token, foreground });

  return {
    base: dark ? "vs-dark" : "vs",
    // The base theme has colors for single languages, which would show up between these.
    inherit: false,
    rules: [
      { token: "", foreground: palette.foreground, background: palette.background },
      { token: "emphasis", fontStyle: "italic" },
      { token: "strong", fontStyle: "bold" },
      color("comment", palette.comment),
      color("keyword", palette.keyword),
      color("metatag", palette.keyword),
      color("string", palette.string),
      color("attribute.value", palette.string),
      color("number", palette.number),
      color("constant", palette.number),
      color("attribute.value.number", palette.number),
      color("attribute.value.unit", palette.number),
      color("type", palette.type),
      color("annotation", palette.type),
      color("predefined", palette.type),
      color("variable", palette.variable),
      color("key", palette.variable),
      color("tag", palette.tag),
      color("attribute.name", palette.attribute),
      color("regexp", palette.regexp),
      color("invalid", palette.invalid),
    ],
    colors: {
      ...(dark ? DARK_COLORS : LIGHT_COLORS),
      "editor.foreground": palette.foreground,
      "editorCursor.foreground": palette.foreground,
      "editorLineNumber.foreground": palette.lineNumber,
      "editorLineNumber.activeForeground": palette.activeLineNumber,
      "editor.selectionBackground": palette.selection,
      "editorIndentGuide.background1": palette.indentGuide,
      "editorIndentGuide.activeBackground1": palette.lineNumber,
      "editorWidget.background": palette.widget,
      "minimap.background": palette.background,
      "editorOverviewRuler.background": palette.background,
    },
  };
}

// The accent colors are the same in both Solarized themes.
const SOLARIZED_ACCENTS = {
  keyword: "#859900",
  string: "#2aa198",
  number: "#d33682",
  type: "#b58900",
  variable: "#268bd2",
  tag: "#268bd2",
  attribute: "#b58900",
  regexp: "#dc322f",
  invalid: "#dc322f",
};

export const MONACO_THEMES: Record<EditorColorTheme, editor.IStandaloneThemeData> = {
  vs: {
    base: "vs",
    inherit: true,
    rules: [{ token: "", background: "#ffffff" }],
    colors: {
      ...LIGHT_COLORS,
      "editorLineNumber.foreground": "#a1a1a1",
      "editorLineNumber.activeForeground": "#525252",
      "minimap.background": "#ffffff",
      "editorOverviewRuler.background": "#ffffff",
    },
  },
  "vs-dark": {
    base: "vs-dark",
    inherit: true,
    rules: [{ token: "", background: "#171717" }],
    colors: {
      ...DARK_COLORS,
      "editorLineNumber.foreground": "#737373",
      "editorLineNumber.activeForeground": "#d4d4d4",
      "minimap.background": "#171717",
      "editorOverviewRuler.background": "#171717",
    },
  },
  "github-light": createTheme({
    mode: "light",
    background: "#ffffff",
    foreground: "#1f2328",
    comment: "#59636e",
    keyword: "#cf222e",
    string: "#0a3069",
    number: "#0550ae",
    type: "#953800",
    variable: "#0550ae",
    tag: "#116329",
    attribute: "#0550ae",
    regexp: "#116329",
    invalid: "#82071e",
    lineNumber: "#8c959f",
    activeLineNumber: "#1f2328",
    selection: "#0969da33",
    indentGuide: "#d1d9e0",
    widget: "#f6f8fa",
  }),
  "github-dark": createTheme({
    mode: "dark",
    background: "#0d1117",
    foreground: "#e6edf3",
    comment: "#8b949e",
    keyword: "#ff7b72",
    string: "#a5d6ff",
    number: "#79c0ff",
    type: "#ffa657",
    variable: "#79c0ff",
    tag: "#7ee787",
    attribute: "#79c0ff",
    regexp: "#7ee787",
    invalid: "#ffa198",
    lineNumber: "#6e7681",
    activeLineNumber: "#e6edf3",
    selection: "#264f78",
    indentGuide: "#21262d",
    widget: "#161b22",
  }),
  "solarized-light": createTheme({
    ...SOLARIZED_ACCENTS,
    mode: "light",
    background: "#fdf6e3",
    foreground: "#657b83",
    comment: "#93a1a1",
    lineNumber: "#93a1a1",
    activeLineNumber: "#586e75",
    selection: "#e0d8c0",
    indentGuide: "#eee8d5",
    widget: "#eee8d5",
  }),
  "solarized-dark": createTheme({
    ...SOLARIZED_ACCENTS,
    mode: "dark",
    background: "#002b36",
    foreground: "#839496",
    comment: "#586e75",
    lineNumber: "#586e75",
    activeLineNumber: "#93a1a1",
    selection: "#274642",
    indentGuide: "#073642",
    widget: "#073642",
  }),
};
