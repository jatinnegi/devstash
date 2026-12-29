import type { ComponentProps, MouseEvent } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";

// `remarkBreaks` keeps single line breaks, which standard Markdown joins into one line.
const REMARK_PLUGINS = [remarkGfm, remarkBreaks];

const COMPONENTS: Components = {
  a: MarkdownLink,
  table: MarkdownTable,
};

// Rendered Markdown, styled by `.markdown-preview` in globals.css. Raw HTML is shown as text.
export function MarkdownPreview({ children }: { children: string }) {
  return (
    <div className="markdown-preview">
      <Markdown remarkPlugins={REMARK_PLUGINS} components={COMPONENTS}>
        {children}
      </Markdown>
    </div>
  );
}

// `react-markdown` also passes its syntax tree node, so only the needed props are used.
function MarkdownLink({
  href,
  title,
  id,
  className,
  children,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
}: ComponentProps<"a">) {
  const isFootnoteLink = href?.startsWith("#");

  return (
    <a
      href={href}
      title={title}
      id={id}
      className={className}
      aria-label={ariaLabel}
      aria-describedby={describedBy}
      {...(isFootnoteLink
        ? { onClick: scrollToTarget }
        : { target: "_blank", rel: "noopener noreferrer" })}
    >
      {children}
    </a>
  );
}

// Following a footnote link would add a history entry, and the item drawer goes back one entry
// to close, so this scrolls instead. Only within this preview, because IDs can repeat in others.
function scrollToTarget(event: MouseEvent<HTMLAnchorElement>) {
  event.preventDefault();
  const link = event.currentTarget;
  link
    .closest(".markdown-preview")
    ?.querySelector(`[id="${CSS.escape(link.hash.slice(1))}"]`)
    ?.scrollIntoView({ block: "nearest" });
}

// Wide tables scroll sideways on their own.
function MarkdownTable({ children }: ComponentProps<"table">) {
  return (
    <div className="overflow-x-auto">
      <table>{children}</table>
    </div>
  );
}
