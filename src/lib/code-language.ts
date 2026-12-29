export const PLAIN_TEXT = "plaintext";

// The parts of a language registered in Monaco that a name can match.
export interface EditorLanguage {
  id: string;
  aliases?: string[];
  extensions?: string[];
}

// Common names that Monaco doesn't list. It highlights JSON only with its JSON language service,
// which the app doesn't load; JavaScript highlighting covers it.
const EXTRA_ALIASES: Record<string, string> = {
  docker: "dockerfile",
  golang: "go",
  json: "javascript",
  jsonc: "javascript",
  zsh: "shell",
};

// Languages are free text ("TypeScript", "tsx", "bash"), so match them to an editor language by
// ID, alias or file extension. Unknown names are shown without highlighting.
export function findEditorLanguage(name: string | null, languages: EditorLanguage[]): string {
  const key = name?.trim().toLowerCase();
  if (!key) {
    return PLAIN_TEXT;
  }

  const wanted = EXTRA_ALIASES[key] ?? key;
  const match =
    languages.find((language) => language.id.toLowerCase() === wanted) ??
    languages.find((language) =>
      language.aliases?.some((alias) => alias.toLowerCase() === wanted),
    ) ??
    languages.find((language) => language.extensions?.includes(`.${wanted}`));
  return match?.id ?? PLAIN_TEXT;
}
