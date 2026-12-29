export function getItemFileUrl(itemId: string): string {
  return `/api/items/${encodeURIComponent(itemId)}/file`;
}
