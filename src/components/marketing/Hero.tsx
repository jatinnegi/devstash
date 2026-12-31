import { ArrowRight, Bookmark, FileText, PanelsTopLeft, Terminal } from "lucide-react";
import type { ComponentType, ReactNode } from "react";

import { GitHubLogo, NotionLogo, SlackLogo, VSCodeLogo } from "@/components/marketing/BrandLogos";
import { ChaosIcons } from "@/components/marketing/ChaosIcons";
import { Container } from "@/components/marketing/Container";
import { CtaLink } from "@/components/marketing/CtaLink";
import { DashboardPreview } from "@/components/marketing/DashboardPreview";
import { GET_STARTED } from "@/components/marketing/links";
import { Lead } from "@/components/marketing/SectionHeader";
import { cn } from "@/lib/utils";

interface ScatteredTool {
  name: string;
  icon: ComponentType;
  // Where the icon starts.
  position: string;
}

const SCATTERED_TOOLS: ScatteredTool[] = [
  { name: "Notion", icon: NotionLogo, position: "top-[8%] left-[8%] -rotate-9" },
  { name: "GitHub", icon: GitHubLogo, position: "top-[12%] left-[66%] rotate-11" },
  { name: "Slack", icon: SlackLogo, position: "top-[24%] left-[38%] rotate-6" },
  { name: "VS Code", icon: VSCodeLogo, position: "top-[44%] left-[12%] rotate-13" },
  { name: "Browser tabs", icon: PanelsTopLeft, position: "top-[42%] left-[72%] -rotate-7" },
  { name: "Terminal", icon: Terminal, position: "top-[54%] left-[42%] -rotate-12" },
  { name: "Text file", icon: FileText, position: "top-[76%] left-[18%] -rotate-5" },
  { name: "Bookmarks", icon: Bookmark, position: "top-[74%] left-[66%] rotate-9" },
];

export function Hero() {
  return (
    <section aria-labelledby="hero-title">
      <Container className="pt-[calc(4rem+clamp(2.5rem,5vw,4rem))]">
        <h1
          id="hero-title"
          className="text-[clamp(2.625rem,5.35vw,4.25rem)] leading-[1.05] font-semibold tracking-[-0.05em] text-balance"
        >
          Stop Losing Your <span className="text-gradient">Developer Knowledge</span>
        </h1>
        <div className="mt-5 mb-[clamp(2rem,4vw,3rem)] flex flex-col items-start justify-between gap-x-12 gap-y-6 lg:flex-row lg:items-end">
          <Lead>
            Your snippets sit in VS Code, your prompts in old chats, your commands in shell history.
            DevStash keeps them in one place you can search.
          </Lead>
          <div className="flex shrink-0 gap-3 max-[34rem]:w-full max-[34rem]:*:flex-1">
            <CtaLink href={GET_STARTED.href}>{GET_STARTED.label}</CtaLink>
            <CtaLink href="#features" variant="outline">
              See Features
            </CtaLink>
          </div>
        </div>
        <ChaosToOrder />
      </Container>
    </section>
  );
}

function ChaosToOrder() {
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1.5fr)]">
      <Panel caption="Your knowledge today...">
        <ChaosIcons label="Notion, GitHub, Slack, VS Code, browser tabs, a terminal, a text file and bookmarks drifting around without order">
          {SCATTERED_TOOLS.map(({ name, icon: Icon, position }) => (
            <span
              key={name}
              className={cn(
                "absolute grid size-14 place-items-center rounded-2xl border bg-card shadow-lg min-[34rem]:size-16 dark:bg-secondary [&_svg]:size-6.5 min-[34rem]:[&_svg]:size-7.5",
                "group-data-animated/chaos:top-0 group-data-animated/chaos:left-0 group-data-animated/chaos:rotate-none group-data-animated/chaos:will-change-transform",
                position,
              )}
            >
              <Icon />
            </span>
          ))}
        </ChaosIcons>
      </Panel>

      {/* The padding centers the arrow on the boxes, without their captions. */}
      <div aria-hidden className="grid place-items-center pt-4 pb-2 lg:pt-9 lg:pb-0">
        <span className="relative grid size-14 animate-pulse-scale place-items-center rounded-full bg-primary text-primary-foreground before:absolute before:inset-0 motion-safe:before:animate-pulse-ring before:rounded-full before:border-2 before:border-primary">
          <ArrowRight className="size-6 max-lg:rotate-90" />
        </span>
      </div>

      <Panel caption="...with DevStash">
        <DashboardPreview />
      </Panel>
    </div>
  );
}

function Panel({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <figure className="grid grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] gap-3">
      <figcaption className="font-medium text-muted-foreground">{caption}</figcaption>
      {children}
    </figure>
  );
}
