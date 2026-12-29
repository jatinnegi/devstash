import { describe, expect, it } from "vitest";

import { findEditorLanguage, PLAIN_TEXT, type EditorLanguage } from "@/lib/code-language";

const LANGUAGES: EditorLanguage[] = [
  { id: "plaintext", aliases: ["Plain Text", "text"], extensions: [".txt"] },
  { id: "typescript", aliases: ["TypeScript", "ts"], extensions: [".ts", ".tsx"] },
  { id: "javascript", aliases: ["JavaScript", "js"], extensions: [".js", ".jsx"] },
  { id: "shell", aliases: ["Shell", "sh"], extensions: [".sh", ".bash"] },
  { id: "csharp", aliases: ["C#"], extensions: [".cs"] },
  { id: "go" },
];

describe("findEditorLanguage", () => {
  it.each([
    ["typescript", "typescript"],
    ["  TypeScript ", "typescript"],
    ["ts", "typescript"],
    ["c#", "csharp"],
    ["tsx", "typescript"],
    ["bash", "shell"],
    ["zsh", "shell"],
    ["golang", "go"],
    ["JSON", "javascript"],
  ])("matches %j to %s", (name, id) => {
    expect(findEditorLanguage(name, LANGUAGES)).toBe(id);
  });

  it.each([[null], [""], ["  "], ["klingon"]])("shows %j as plain text", (name) => {
    expect(findEditorLanguage(name, LANGUAGES)).toBe(PLAIN_TEXT);
  });
});
