import { Sparkles } from "lucide-react";

import { type CodeLine, CodeTokens } from "@/components/marketing/CodeTokens";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const CODE_LINES: CodeLine[] = [
  [["keyword", "export async function"], " ", ["name", "fetchWithRetry"], "("],
  ["  url: ", ["type", "string"], ","],
  ["  retries = ", ["number", "3"], ","],
  ["): ", ["type", "Promise"], "<", ["type", "Response"], "> {"],
  [
    "  ",
    ["keyword", "const"],
    " response = ",
    ["keyword", "await"],
    " ",
    ["name", "fetch"],
    "(url);",
  ],
  [
    "  ",
    ["keyword", "if"],
    " (response.ok || retries === ",
    ["number", "0"],
    ") ",
    ["keyword", "return"],
    " response;",
  ],
  [],
  ["  ", ["comment", "// Wait longer before every new attempt"]],
  ["  ", ["keyword", "await"], " ", ["name", "sleep"], "(", ["number", "1000"], " / retries);"],
  [
    "  ",
    ["keyword", "return"],
    " ",
    ["name", "fetchWithRetry"],
    "(url, retries - ",
    ["number", "1"],
    ");",
  ],
  ["}"],
];

// The tags appear one after the other, after the editor has faded in.
const AI_TAGS = [
  { name: "typescript", delay: "delay-600" },
  { name: "fetch", delay: "delay-750" },
  { name: "retry", delay: "delay-900" },
  { name: "error-handling", delay: "delay-1050" },
  { name: "async", delay: "delay-1200" },
];

// A code editor with tags suggested for its code. Must be inside `Reveal`.
export function AiTagsDemo() {
  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-2xl shadow-black/10 dark:shadow-black/45">
      <div className="flex items-center gap-4 border-b px-4.5 py-3 font-mono text-[0.8125rem] font-medium whitespace-nowrap">
        <span aria-hidden className="flex gap-1.75 *:size-3 *:rounded-full">
          <span className="bg-window-close" />
          <span className="bg-window-minimize" />
          <span className="bg-window-zoom" />
        </span>
        <span className="truncate">fetch-with-retry.ts</span>
        <span className="ml-auto text-muted-foreground">TypeScript</span>
      </div>

      <pre className="overflow-x-auto py-4.5 font-mono text-[0.84375rem] leading-[1.75] [counter-reset:line]">
        <code className="block w-max pr-4.5">
          {CODE_LINES.map((line, index) => (
            <span
              key={index}
              className="block [counter-increment:line] before:mr-4.5 before:ml-3 before:inline-block before:w-6 before:text-right before:text-muted-foreground/70 before:content-[counter(line)]"
            >
              <CodeTokens line={line} />
            </span>
          ))}
        </code>
      </pre>

      <div className="border-t bg-brand/12 p-4.5">
        <h3 className="flex items-center gap-2 text-[0.9375rem] font-semibold">
          <Sparkles aria-hidden className="size-4 text-brand-text" />
          AI Generated Tags
        </h3>
        <ul className="mt-3 flex flex-wrap gap-2">
          {AI_TAGS.map(({ name, delay }) => (
            <li
              key={name}
              className={cn(
                "transition-[opacity,scale] duration-400 ease-out motion-safe:group-data-waiting/reveal:scale-80 motion-safe:group-data-waiting/reveal:opacity-0",
                delay,
              )}
            >
              <Badge className="h-7 rounded-lg bg-brand px-3 text-sm text-brand-foreground">
                {name}
              </Badge>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
