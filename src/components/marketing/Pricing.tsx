import { Container } from "@/components/marketing/Container";
import { PricingPlans } from "@/components/marketing/PricingPlans";

export function Pricing() {
  return (
    <section id="pricing" aria-labelledby="pricing-title" className="scroll-mt-16">
      <Container className="py-[clamp(4.5rem,9vw,7.5rem)]">
        <PricingPlans titleId="pricing-title" />
      </Container>
    </section>
  );
}
