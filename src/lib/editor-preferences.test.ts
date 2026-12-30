import { describe, expect, it } from "vitest";

import { EDITOR_THEMES, getEditorThemeMode, resolveEditorTheme } from "@/lib/editor-preferences";

describe("resolveEditorTheme", () => {
  it("follows the app's mode for auto", () => {
    expect(resolveEditorTheme("auto", false)).toBe("vs");
    expect(resolveEditorTheme("auto", true)).toBe("vs-dark");
  });

  it.each(EDITOR_THEMES.filter((theme) => theme !== "auto"))("keeps %s in both modes", (theme) => {
    expect(resolveEditorTheme(theme, false)).toBe(theme);
    expect(resolveEditorTheme(theme, true)).toBe(theme);
  });
});

describe("getEditorThemeMode", () => {
  it("has no mode of its own for auto", () => {
    expect(getEditorThemeMode("auto")).toBeUndefined();
  });

  it("knows light and dark themes", () => {
    expect(getEditorThemeMode("vs")).toBe("light");
    expect(getEditorThemeMode("vs-dark")).toBe("dark");
    expect(getEditorThemeMode("solarized-light")).toBe("light");
    expect(getEditorThemeMode("github-dark")).toBe("dark");
  });
});
