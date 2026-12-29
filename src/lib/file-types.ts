// Upload rules for file and image items, shared by the browser and the server.

const MB = 1024 * 1024;

export const FILE_ITEM_TYPE_NAMES = ["file", "image"] as const;
export type FileItemTypeName = (typeof FILE_ITEM_TYPE_NAMES)[number];

export function isFileItemTypeName(typeName: string): typeName is FileItemTypeName {
  return (FILE_ITEM_TYPE_NAMES as readonly string[]).includes(typeName);
}

interface FileRules {
  maxSize: number;
  // Accepted MIME types per extension. The first one is used when the browser doesn't know the
  // file's type or reports another one, which is common for `.toml`, `.yaml` or `.csv`.
  contentTypes: Record<string, readonly [string, ...string[]]>;
}

const FILE_RULES: Record<FileItemTypeName, FileRules> = {
  image: {
    maxSize: 5 * MB,
    contentTypes: {
      png: ["image/png"],
      jpg: ["image/jpeg"],
      jpeg: ["image/jpeg"],
      gif: ["image/gif"],
      webp: ["image/webp"],
      svg: ["image/svg+xml"],
    },
  },
  file: {
    maxSize: 10 * MB,
    contentTypes: {
      pdf: ["application/pdf"],
      txt: ["text/plain"],
      md: ["text/markdown"],
      json: ["application/json"],
      yaml: ["application/x-yaml", "text/yaml"],
      yml: ["application/x-yaml", "text/yaml"],
      xml: ["application/xml", "text/xml"],
      csv: ["text/csv"],
      toml: ["application/toml"],
      ini: ["text/plain"],
    },
  },
};

export interface FileInfo {
  fileName: string;
  contentType: string;
  size: number;
}

// Lowercase and without the dot; empty if there is none.
export function getFileExtension(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  return dot === -1 ? "" : fileName.slice(dot + 1).toLowerCase();
}

function getContentTypes(typeName: FileItemTypeName, fileName: string) {
  const { contentTypes } = FILE_RULES[typeName];
  const extension = getFileExtension(fileName);
  return Object.hasOwn(contentTypes, extension) ? contentTypes[extension] : undefined;
}

// The MIME type to upload a file with. Files with an unknown extension keep the reported type
// and are rejected by `getFileError`.
export function getUploadContentType(
  typeName: FileItemTypeName,
  fileName: string,
  reportedType: string,
): string {
  const accepted = getContentTypes(typeName, fileName);
  return !accepted || accepted.includes(reportedType) ? reportedType : accepted[0];
}

// Why the file can't be saved as an item of this type; null if it can.
export function getFileError(
  typeName: FileItemTypeName,
  { fileName, contentType, size }: FileInfo,
): string | null {
  const accepted = getContentTypes(typeName, fileName);
  if (!accepted) {
    return `This file type isn't supported. Use ${getExtensionList(typeName)}.`;
  }
  if (!accepted.includes(contentType)) {
    return "The file's type doesn't match its extension.";
  }
  if (size <= 0) {
    return "This file is empty.";
  }
  const { maxSize } = FILE_RULES[typeName];
  if (size > maxSize) {
    return `This file is too large. The limit is ${formatFileSize(maxSize)}.`;
  }
  return null;
}

export function getMaxFileSize(typeName: FileItemTypeName): number {
  return FILE_RULES[typeName].maxSize;
}

// For the `accept` attribute of a file input: ".png,.jpg".
export function getAcceptedExtensions(typeName: FileItemTypeName): string {
  return Object.keys(FILE_RULES[typeName].contentTypes)
    .map((extension) => `.${extension}`)
    .join(",");
}

// For people: "PNG, JPG or GIF".
export function getExtensionList(typeName: FileItemTypeName): string {
  const extensions = Object.keys(FILE_RULES[typeName].contentTypes).map((extension) =>
    extension.toUpperCase(),
  );
  return `${extensions.slice(0, -1).join(", ")} or ${extensions.at(-1)}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const [value, unit] = bytes < MB ? [bytes / 1024, "KB"] : [bytes / MB, "MB"];
  // One decimal at most: "1.5 MB", "5 MB".
  return `${Number(value.toFixed(1))} ${unit}`;
}
