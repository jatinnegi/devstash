import { toast } from "sonner";

// Text that still has to load can be passed as a promise.
export async function copyToClipboard(text: string | Promise<string>) {
  try {
    if (typeof text === "string") {
      await navigator.clipboard.writeText(text);
    } else {
      const blob = text.then((value) => new Blob([value], { type: "text/plain" }));
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
    }
    toast.success("Copied to clipboard");
  } catch {
    toast.error("Couldn't copy to the clipboard");
  }
}
