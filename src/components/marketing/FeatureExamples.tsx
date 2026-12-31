import { Search } from "lucide-react";

import { type CodeLine, CodeTokens } from "@/components/marketing/CodeTokens";
import { ItemTypeIcon, type SystemItemTypeName } from "@/components/marketing/ItemTypeIcon";
import { getItemTypeClasses } from "@/lib/item-types";
import { cn } from "@/lib/utils";

const SNIPPET_LINES: CodeLine[] = [
  [["keyword", "export function"], " ", ["name", "useDebounce"], "(value, ms) {"],
  ["  ", ["keyword", "const"], " [saved, save] = ", ["name", "useState"], "(value);"],
  ["  ", ["name", "useEffect"], "(() => {"],
  ["    ", ["keyword", "const"], " id = ", ["name", "setTimeout"], "(save, ms, value);"],
  ["    ", ["keyword", "return"], " () => ", ["name", "clearTimeout"], "(id);"],
];

const COMMAND_LINES: CodeLine[] = [
  [["comment", "# Free up disk space"]],
  [["shell", "$"], " docker system prune -af --volumes"],
  [],
  [["comment", "# Undo the last commit, keep the changes"]],
  [["shell", "$"], " git reset --soft HEAD~1"],
];

const FILES = [
  { label: "PDF", name: "api-contract.pdf", size: "1.5 MB" },
  { label: "YML", name: "docker-compose.yml", size: "2 KB" },
  { label: "MD", name: "onboarding.md", size: "14 KB" },
];

const COLLECTIONS: { name: string; count: number; types: SystemItemTypeName[] }[] = [
  { name: "React Patterns", count: 12, types: ["snippet", "note", "link"] },
  { name: "DevOps", count: 8, types: ["command", "file", "prompt"] },
];

function CodeExample({ lines }: { lines: CodeLine[] }) {
  return (
    <pre className="font-mono text-[0.6875rem] min-[34rem]:text-[0.78125rem]">
      {lines.map((line, index) => (
        <span key={index} className="block min-h-[1lh]">
          <CodeTokens line={line} />
        </span>
      ))}
    </pre>
  );
}

export function SnippetExample() {
  return <CodeExample lines={SNIPPET_LINES} />;
}

export function CommandExample() {
  return <CodeExample lines={COMMAND_LINES} />;
}

export function PromptExample() {
  return (
    <p className="text-base leading-relaxed">
      You are a senior engineer reviewing a pull request. List{" "}
      <strong className={cn("font-bold", getItemTypeClasses("prompt").text)}>bugs</strong> first,
      then risks, then style. Quote the line you mean.
    </p>
  );
}

export function SearchExample() {
  return (
    <div className="grid gap-2 text-[0.9375rem] *:flex *:items-center *:gap-2.5 *:rounded-lg *:px-3.5 *:py-2.5">
      <div className="bg-card">
        <Search className="size-4 shrink-0" />
        dockcln
        <kbd className="ml-auto font-mono text-[0.8125rem] text-muted-foreground">⌘K</kbd>
      </div>
      <div className="bg-card/60">
        <ItemTypeIcon type="command" />
        <span>
          <Match>Dock</Match>er <Match>cl</Match>ea<Match>n</Match>up
        </span>
      </div>
    </div>
  );
}

function Match({ children }: { children: string }) {
  return (
    <mark className={cn("rounded-xs font-semibold", getItemTypeClasses("note").tile)}>
      {children}
    </mark>
  );
}

export function FilesExample() {
  return (
    <ul className="grid gap-1.5">
      {FILES.map(({ label, name, size }) => (
        <li key={name} className="flex items-center gap-3 rounded-lg bg-card py-1.75 pr-3 pl-1.75">
          <span
            className={cn(
              "w-10.5 rounded-md text-center font-mono text-xs leading-6 font-semibold",
              getItemTypeClasses("file").tile,
            )}
          >
            {label}
          </span>
          <span className="truncate">{name}</span>
          <span className="ml-auto shrink-0 text-muted-foreground">{size}</span>
        </li>
      ))}
    </ul>
  );
}

export function CollectionsExample() {
  return (
    <ul className="grid gap-2">
      {COLLECTIONS.map(({ name, count, types }) => (
        <li key={name} className="rounded-lg bg-card px-3.5 py-2">
          <div className="flex justify-between gap-2">
            <span className="font-semibold">{name}</span>
            <span className="text-muted-foreground">{count} items</span>
          </div>
          <div className="mt-0.5 flex gap-2">
            {types.map((type) => (
              <ItemTypeIcon key={type} type={type} />
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}
