import { cacheLife } from "next/cache";
import Link from "next/link";

import { Container } from "@/components/marketing/Container";
import { FOOTER_COLUMNS } from "@/components/marketing/links";
import { AppLogo } from "@/components/shared/AppLogo";

export function MarketingFooter() {
  return (
    <footer className="border-t text-[0.9375rem] text-muted-foreground">
      <Container className="grid grid-cols-2 gap-8 pt-12 pb-10 md:grid-cols-[minmax(0,2fr)_repeat(2,minmax(0,1fr))]">
        <div className="max-md:col-span-full">
          <Link href="/" className="inline-flex items-center gap-2.5 text-foreground">
            <AppLogo />
          </Link>
          <p className="mt-3">One searchable home for your developer knowledge.</p>
        </div>
        {FOOTER_COLUMNS.map(({ id, title, links }) => (
          <nav key={id} aria-labelledby={id}>
            <h2 id={id} className="mb-2 font-semibold text-foreground">
              {title}
            </h2>
            <ul>
              {links.map(({ label, href }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="inline-block py-1 transition-colors hover:text-foreground"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </Container>
      <Container className="pt-5 pb-8">
        <p>
          © <CurrentYear /> DevStash
        </p>
      </Container>
    </footer>
  );
}

// Cached, because reading the date would otherwise keep the page from being prerendered.
async function CurrentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}
