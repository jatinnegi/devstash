import { Container } from "@/components/marketing/Container";
import { Reveal } from "@/components/marketing/Reveal";
import { SectionHeader } from "@/components/marketing/SectionHeader";
import { TypeIcon } from "@/components/shared/TypeIcon";
import { getItemTypeClasses, getItemTypeLabel, SORTED_SYSTEM_ITEM_TYPES } from "@/lib/item-types";
import { cn } from "@/lib/utils";

export function ItemTypes() {
  return (
    <section aria-labelledby="types-title">
      <Container className="pb-[clamp(4.5rem,9vw,7.5rem)]">
        <Reveal>
          <SectionHeader
            id="types-title"
            title={
              <>
                Your Developer Knowledge,{" "}
                <span className="mx-auto block w-fit text-gradient text-gradient-types">
                  All in One Place
                </span>
              </>
            }
            lead="Seven item types, one search, and collections that hold any mix of them."
            className="justify-items-center text-center [&>p]:max-w-2xl"
          />
        </Reveal>
        <Reveal className="mt-[clamp(2rem,4vw,3rem)]">
          {/* The padding of the outer element is a border with a gradient. */}
          <div className="rounded-[2rem] bg-linear-to-b from-border to-brand/75 p-px shadow-[0_1.25rem_4.5rem_-0.75rem] shadow-brand/35">
            <ul className="flex flex-wrap justify-center gap-y-5 rounded-[calc(2rem-1px)] bg-card px-2 py-5 min-[42rem]:flex-nowrap min-[42rem]:px-3">
              {SORTED_SYSTEM_ITEM_TYPES.map(({ name, slug, icon }) => (
                <li
                  key={name}
                  className="flex flex-[0_0_25%] flex-col items-center justify-center gap-2 text-sm font-medium min-[42rem]:flex-1 lg:flex-auto lg:flex-row lg:gap-3 lg:border-l lg:text-base lg:first:border-l-0"
                >
                  <span
                    className={cn(
                      "grid size-10 shrink-0 place-items-center rounded-xl shadow-[0_0.25rem_1rem_-0.125rem]",
                      getItemTypeClasses(name).tile,
                    )}
                  >
                    <TypeIcon aria-hidden icon={icon} className="size-5" />
                  </span>
                  {getItemTypeLabel(slug)}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
