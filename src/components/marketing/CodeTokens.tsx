import { Fragment } from "react";

import { getItemTypeClasses } from "@/lib/item-types";

const TOKEN_CLASSES = {
  keyword: "text-violet-600 dark:text-violet-400",
  name: "text-blue-700 dark:text-blue-400",
  type: "text-emerald-700 dark:text-emerald-400",
  number: "text-orange-700 dark:text-orange-400",
  comment: "text-muted-foreground",
  shell: getItemTypeClasses("command").text,
};

// Plain text, or text with the color of its kind.
type CodeToken = string | [kind: keyof typeof TOKEN_CLASSES, text: string];

export type CodeLine = CodeToken[];

// Highlighted code without an editor, for a line that never changes.
export function CodeTokens({ line }: { line: CodeLine }) {
  return line.map((token, index) =>
    typeof token === "string" ? (
      <Fragment key={index}>{token}</Fragment>
    ) : (
      <span key={index} className={TOKEN_CLASSES[token[0]]}>
        {token[1]}
      </span>
    ),
  );
}
