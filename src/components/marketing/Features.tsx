import { FolderOpen, type LucideIcon, Search } from "lucide-react";
import type { ReactNode } from "react";

import { ProBadge } from "@/components/layout/ProBadge";
import { Container } from "@/components/marketing/Container";
import {
  CollectionsExample,
  CommandExample,
  FilesExample,
  PromptExample,
  SearchExample,
  SnippetExample,
} from "@/components/marketing/FeatureExamples";
import { ItemTypeIcon, type SystemItemTypeName } from "@/components/marketing/ItemTypeIcon";
import { Reveal } from "@/components/marketing/Reveal";
import { SectionHeader } from "@/components/marketing/SectionHeader";
import { Card, CardContent } from "@/components/ui/card";
import { getItemTypeClasses } from "@/lib/item-types";
import { cn } from "@/lib/utils";

interface Feature {
  title: string;
  description: string;
  // Sets the color, and the icon if there is no other one.
  type: SystemItemTypeName;
  icon?: LucideIcon;
  isPro?: boolean;
  example: ReactNode;
}

const FEATURES: Feature[] = [
  {
    title: "Code Snippets",
    description:
      "Save hooks, queries and helpers in a real code editor, highlighted for the language you pick.",
    type: "snippet",
    example: <SnippetExample />,
  },
  {
    title: "AI Prompts",
    description:
      "Write prompts and system messages in Markdown, then copy them into any chat with one click.",
    type: "prompt",
    example: <PromptExample />,
  },
  {
    title: "Instant Search",
    description:
      "Press ⌘K and start typing. You get the right item even when you skip a few letters.",
    type: "note",
    icon: Search,
    example: <SearchExample />,
  },
  {
    title: "Commands",
    description: "Keep the flags you always forget, next to a note on what the command does.",
    type: "command",
    example: <CommandExample />,
  },
  {
    title: "Files & Docs",
    description: "Upload PDFs, configs and docs up to 10 MB, plus images up to 5 MB.",
    type: "file",
    isPro: true,
    example: <FilesExample />,
  },
  {
    title: "Collections",
    description:
      "Group items of any type by project or topic. One item can be in several collections.",
    type: "link",
    icon: FolderOpen,
    example: <CollectionsExample />,
  },
];

export function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="scroll-mt-16">
      <Container className="py-[clamp(4.5rem,9vw,7.5rem)]">
        <Reveal>
          <SectionHeader
            id="features-title"
            title="One Home for Everything You Reuse"
            lead="Each type gets the tools it needs, from a code editor for snippets to downloads for files."
          />
        </Reveal>
        <ul className="mt-[clamp(2rem,4vw,3.25rem)] grid grid-cols-[minmax(0,1fr)] gap-5 min-[42rem]:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <li key={feature.title}>
              <Reveal className="h-full">
                <FeatureCard {...feature} />
              </Reveal>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

function FeatureCard({ title, description, type, icon: Icon, isPro, example }: Feature) {
  const { text, tint } = getItemTypeClasses(type);

  return (
    <Card className="h-full gap-0 rounded-2xl py-0 text-base">
      <div
        aria-hidden
        className={cn(
          "grid h-44 grid-cols-[minmax(0,1fr)] content-center overflow-hidden p-5 text-[0.8125rem] leading-[1.7]",
          tint,
        )}
      >
        {example}
      </div>
      <CardContent className="px-5 pt-5 pb-6">
        <h3 className="flex items-center gap-2 text-lg leading-snug font-semibold tracking-tight">
          {Icon ? (
            <Icon aria-hidden className={cn("size-5 shrink-0", text)} />
          ) : (
            <ItemTypeIcon type={type} className="size-5" />
          )}
          {title}
          {isPro && <ProBadge />}
        </h3>
        <p className="mt-1.5 text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}
