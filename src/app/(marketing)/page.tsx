import type { Metadata } from "next";

import { AiSection } from "@/components/marketing/AiSection";
import { CallToAction } from "@/components/marketing/CallToAction";
import { Features } from "@/components/marketing/Features";
import { Hero } from "@/components/marketing/Hero";
import { ItemTypes } from "@/components/marketing/ItemTypes";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { MarketingNav } from "@/components/marketing/MarketingNav";
import { Pricing } from "@/components/marketing/Pricing";

export const metadata: Metadata = {
  title: "DevStash: One Hub for Your Developer Knowledge",
  description:
    "Keep your code snippets, AI prompts, commands, notes, files, images and links in one searchable place.",
};

export default function HomePage() {
  return (
    // With reduced motion, nothing on the page is animated, including the buttons.
    <div className="overflow-x-clip leading-relaxed motion-reduce:**:animate-none motion-reduce:**:transition-none">
      <a
        href="#main"
        className="sr-only rounded-lg bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-20 focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <MarketingNav />
      <main id="main" tabIndex={-1} className="outline-none">
        <Hero />
        <Features />
        <AiSection />
        <Pricing />
        <ItemTypes />
        <CallToAction />
      </main>
      <MarketingFooter />
    </div>
  );
}
