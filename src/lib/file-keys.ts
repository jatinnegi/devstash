import { getFileExtension } from "@/lib/file-types";

// Every file of a user is stored under this prefix in R2, so a key shows who owns the file.
export function getUserFilePrefix(userId: string): string {
  return `${userId}/`;
}

// The random part keeps keys unique and impossible to guess.
export function createFileKey(userId: string, fileName: string): string {
  return `${getUserFilePrefix(userId)}${crypto.randomUUID()}.${getFileExtension(fileName)}`;
}

export function isUserFileKey(userId: string, key: string): boolean {
  return key.startsWith(getUserFilePrefix(userId));
}
