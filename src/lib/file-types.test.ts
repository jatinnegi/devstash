import { describe, expect, it } from "vitest";

import {
  formatFileSize,
  getAcceptedExtensions,
  getExtensionList,
  getFileError,
  getFileExtension,
  getUploadContentType,
  isFileItemTypeName,
} from "@/lib/file-types";

const MB = 1024 * 1024;

describe("isFileItemTypeName", () => {
  it.each([
    ["file", true],
    ["image", true],
    ["snippet", false],
  ])("%s → %s", (name, expected) => {
    expect(isFileItemTypeName(name)).toBe(expected);
  });
});

describe("getFileExtension", () => {
  it.each([
    ["photo.PNG", "png"],
    ["archive.tar.gz", "gz"],
    [".ini", "ini"],
    ["README", ""],
    ["name.", ""],
  ])("%s → %j", (fileName, expected) => {
    expect(getFileExtension(fileName)).toBe(expected);
  });
});

describe("getUploadContentType", () => {
  it.each([
    ["keeps an accepted type", "a.yaml", "text/yaml", "text/yaml"],
    ["fills in a missing type", "a.toml", "", "application/toml"],
    ["replaces a type the browser got wrong", "a.csv", "application/vnd.ms-excel", "text/csv"],
    ["keeps the type of an unknown extension", "a.exe", "application/x-msdownload", "application/x-msdownload"],
  ])("%s", (_name, fileName, reported, expected) => {
    expect(getUploadContentType("file", fileName, reported)).toBe(expected);
  });
});

describe("getFileError", () => {
  it.each([
    ["image", "a.png", "image/png"],
    ["image", "a.JPG", "image/jpeg"],
    ["image", "a.jpeg", "image/jpeg"],
    ["image", "a.gif", "image/gif"],
    ["image", "a.webp", "image/webp"],
    ["image", "a.svg", "image/svg+xml"],
    ["file", "a.pdf", "application/pdf"],
    ["file", "a.txt", "text/plain"],
    ["file", "a.md", "text/markdown"],
    ["file", "a.json", "application/json"],
    ["file", "a.yaml", "application/x-yaml"],
    ["file", "a.yml", "text/yaml"],
    ["file", "a.xml", "application/xml"],
    ["file", "a.xml", "text/xml"],
    ["file", "a.csv", "text/csv"],
    ["file", "a.toml", "application/toml"],
    ["file", "a.ini", "text/plain"],
  ] as const)("accepts as %s: %s (%s)", (typeName, fileName, contentType) => {
    expect(getFileError(typeName, { fileName, contentType, size: 1 })).toBeNull();
  });

  it.each([
    ["image", "a.pdf", "application/pdf"],
    ["file", "a.png", "image/png"],
    ["file", "a.html", "text/html"],
    ["file", "README", "text/plain"],
    // Not an extension, but a property every object has.
    ["file", "a.constructor", "text/plain"],
  ] as const)("rejects as %s: %s", (typeName, fileName, contentType) => {
    expect(getFileError(typeName, { fileName, contentType, size: 1 })).toMatch(/isn't supported/);
  });

  it("rejects a type that doesn't match the extension", () => {
    const file = { fileName: "a.png", contentType: "text/html", size: 1 };
    expect(getFileError("image", file)).toBe("The file's type doesn't match its extension.");
  });

  it.each([
    ["image", "a.png", "image/png", 5],
    ["file", "a.pdf", "application/pdf", 10],
  ] as const)("limits the size of a %s", (typeName, fileName, contentType, limit) => {
    const file = { fileName, contentType };
    expect(getFileError(typeName, { ...file, size: limit * MB })).toBeNull();
    expect(getFileError(typeName, { ...file, size: limit * MB + 1 })).toBe(
      `This file is too large. The limit is ${limit} MB.`,
    );
    expect(getFileError(typeName, { ...file, size: 0 })).toBe("This file is empty.");
  });
});

describe("extension lists", () => {
  it("lists them for the file input and for people", () => {
    expect(getAcceptedExtensions("image")).toBe(".png,.jpg,.jpeg,.gif,.webp,.svg");
    expect(getExtensionList("image")).toBe("PNG, JPG, JPEG, GIF, WEBP or SVG");
  });
});

describe("formatFileSize", () => {
  it.each([
    [512, "512 B"],
    [1536, "1.5 KB"],
    [5 * MB, "5 MB"],
    [2.25 * MB, "2.3 MB"],
  ])("%d → %s", (bytes, expected) => {
    expect(formatFileSize(bytes)).toBe(expected);
  });
});
