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

import { MONACO_THEMES } from "@/components/editor/monaco-themes";
import type { EditorColorTheme } from "@/lib/editor-preferences";

// Not the plain name, because "vs" and "vs-dark" are Monaco's own themes.
const getThemeName = (theme: string) => `devstash-${theme}`;

for (const [theme, data] of Object.entries(MONACO_THEMES)) {
  editor.defineTheme(getThemeName(theme), data);
}

// All editors share one theme.
function setEditorTheme(theme: EditorColorTheme) {
  editor.setTheme(getThemeName(theme));
}

// Monaco measures characters when an editor is created, which can be before the font has loaded.
document.fonts.addEventListener("loadingdone", () => editor.remeasureFonts());

export { editor, languages, setEditorTheme };
