// The header that makes the browser download a file under its own name: a plain name for old
// clients and the exact one, encoded (RFC 6266).
export function getAttachmentHeader(fileName: string): string {
  const plainName = fileName.replace(/[^\x20-\x7e]|["%\\]/g, "_");
  const encodedName = encodeURIComponent(fileName.toWellFormed()).replace(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `attachment; filename="${plainName}"; filename*=UTF-8''${encodedName}`;
}
