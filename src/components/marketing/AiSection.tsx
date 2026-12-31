import { AiTagsDemo } from "@/components/marketing/AiTagsDemo";
import { CheckListItem } from "@/components/marketing/CheckListItem";
import { Container } from "@/components/marketing/Container";
import { Reveal } from "@/components/marketing/Reveal";
import { SectionHeader } from "@/components/marketing/SectionHeader";
import { Badge } from "@/components/ui/badge";

const AI_FEATURES = [
  {
    name: "Auto-tagging",
    description: "suggests tags from the title and content. You choose which ones to keep.",
  },
  { name: "Summaries", description: "shorten long notes, prompts and files." },
  { name: "Explain code", description: "describes a snippet or command in plain English." },
  { name: "Prompt optimizer", description: "rewrites a prompt to make it clearer." },
];

export function AiSection() {
  return (
    <section
      id="ai"
      aria-labelledby="ai-title"
      className="scroll-mt-16 border-y bg-muted dark:bg-card/50"
    >
      <Container className="grid grid-cols-[minmax(0,1fr)] items-center gap-[clamp(2.5rem,6vw,5rem)] py-[clamp(4.5rem,8vw,7rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <Reveal>
          <Badge className="mb-4.5 h-6.5 bg-brand px-3 text-[0.8125rem] font-semibold text-brand-foreground">
            Pro Feature
          </Badge>
          <SectionHeader
            id="ai-title"
            title="Let AI Do the Tidying"
            lead="Save first, organize later. AI helps you label, understand and improve what you keep."
          />
          <ul className="mt-8 grid gap-3.5 text-muted-foreground">
            {AI_FEATURES.map(({ name, description }) => (
              <CheckListItem key={name}>
                <strong className="font-semibold text-foreground">{name}</strong> {description}
              </CheckListItem>
            ))}
          </ul>
        </Reveal>
        <Reveal>
          <AiTagsDemo />
        </Reveal>
      </Container>
    </section>
  );
}
