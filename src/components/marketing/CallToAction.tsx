import { Container } from "@/components/marketing/Container";
import { CtaLink } from "@/components/marketing/CtaLink";
import { GET_STARTED } from "@/components/marketing/links";
import { Reveal } from "@/components/marketing/Reveal";
import { SectionHeader } from "@/components/marketing/SectionHeader";

export function CallToAction() {
  return (
    <section aria-labelledby="cta-title" className="border-t">
      <Container className="py-[clamp(3rem,7vw,5.5rem)]">
        <Reveal className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <SectionHeader
            id="cta-title"
            title="Ready to Organize Your Knowledge?"
            lead="Start with the snippet you looked up twice this week."
            className="gap-3"
          />
          <CtaLink href={GET_STARTED.href}>{GET_STARTED.label}</CtaLink>
        </Reveal>
      </Container>
    </section>
  );
}
