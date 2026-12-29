// Monaco with only the features the app uses, bundled instead of loaded from a CDN. It is large and
// needs the browser, so import it only through `CodeEditor`, which loads it on demand.
import { editor, languages } from "monaco-editor/editor";
import "monaco-editor/features/bracketMatching/register";
import "monaco-editor/features/caretOperations/register";
import "monaco-editor/features/clipboard/register";
import "monaco-editor/features/codicon/register";
import "monaco-editor/features/comment/register";
import "monaco-editor/features/cursorUndo/register";
import "monaco-editor/features/find/register";
import "monaco-editor/features/folding/register";
import "monaco-editor/features/indentation/register";
import "monaco-editor/features/lineSelection/register";
import "monaco-editor/features/linesOperations/register";
import "monaco-editor/features/multicursor/register";
import "monaco-editor/features/toggleTabFocusMode/register";
import "monaco-editor/features/wordOperations/register";
// Syntax highlighting only. The language services would report errors in code that is fine, such as
// imports that can't be resolved in a snippet.
import "monaco-editor/languages/definitions/register.all";

const LIGHT_THEME = "devstash-light";
const DARK_THEME = "devstash-dark";

// Transparent, so the editor shows the background of its frame.
const TRANSPARENT = "#00000000";

editor.defineTheme(LIGHT_THEME, {
  base: "vs",
  inherit: true,
  rules: [],
  colors: {
    "editor.background": TRANSPARENT,
    "editorGutter.background": TRANSPARENT,
    "editorLineNumber.foreground": "#a1a1a1",
    "editorLineNumber.activeForeground": "#525252",
    "editor.lineHighlightBackground": "#0000000a",
    "editor.lineHighlightBorder": TRANSPARENT,
    "scrollbar.shadow": TRANSPARENT,
    "scrollbarSlider.background": "#00000026",
    "scrollbarSlider.hoverBackground": "#00000040",
    "scrollbarSlider.activeBackground": "#00000059",
  },
});

editor.defineTheme(DARK_THEME, {
  base: "vs-dark",
  inherit: true,
  rules: [],
  colors: {
    "editor.background": TRANSPARENT,
    "editorGutter.background": TRANSPARENT,
    "editorLineNumber.foreground": "#737373",
    "editorLineNumber.activeForeground": "#d4d4d4",
    "editor.lineHighlightBackground": "#ffffff0a",
    "editor.lineHighlightBorder": TRANSPARENT,
    "scrollbar.shadow": TRANSPARENT,
    "scrollbarSlider.background": "#ffffff26",
    "scrollbarSlider.hoverBackground": "#ffffff40",
    "scrollbarSlider.activeBackground": "#ffffff59",
  },
});

// Follows the OS setting, like the rest of the app (globals.css). All editors share one theme.
const darkMode = window.matchMedia("(prefers-color-scheme: dark)");

function applyTheme() {
  editor.setTheme(darkMode.matches ? DARK_THEME : LIGHT_THEME);
}

applyTheme();
darkMode.addEventListener("change", applyTheme);

// Monaco measures characters when an editor is created, which can be before the font has loaded.
document.fonts.addEventListener("loadingdone", () => editor.remeasureFonts());

export { editor, languages };
