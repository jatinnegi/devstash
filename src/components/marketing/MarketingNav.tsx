"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";

import { Container } from "@/components/marketing/Container";
import { GET_STARTED, NAV_LINKS, SIGN_IN } from "@/components/marketing/links";
import { AppLogo } from "@/components/shared/AppLogo";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const SCROLLED_AFTER = 16; // px

function subscribeToScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

function useIsScrolled(): boolean {
  return useSyncExternalStore(
    subscribeToScroll,
    () => window.scrollY > SCROLLED_AFTER,
    () => false,
  );
}

export function MarketingNav() {
  const isScrolled = useIsScrolled();

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-10 border-b backdrop-blur-md transition-colors duration-250",
        isScrolled ? "bg-background/92" : "border-transparent bg-background/45",
      )}
    >
      <Container>
        <nav aria-label="Main" className="flex h-16 items-center gap-4 md:gap-10">
          <Link href="/" className="flex items-center gap-2.5">
            <AppLogo />
          </Link>
          <div className="flex gap-7 text-[0.9375rem] text-muted-foreground max-md:hidden">
            {NAV_LINKS.map(({ label, href }) => (
              <Link key={href} href={href} className="transition-colors hover:text-foreground">
                {label}
              </Link>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Link
              href={SIGN_IN.href}
              className={cn(buttonVariants({ variant: "ghost", size: "lg" }), "px-4 max-md:hidden")}
            >
              {SIGN_IN.label}
            </Link>
            <Link href={GET_STARTED.href} className={cn(buttonVariants({ size: "lg" }), "px-4")}>
              {GET_STARTED.label}
            </Link>
            <MobileMenu />
          </div>
        </nav>
      </Container>
    </header>
  );
}

function MobileMenu() {
  return (
    // Not modal, because a modal menu blocks the scrolling to a section.
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon-lg" aria-label="Menu" className="md:hidden" />}
      >
        <Menu className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={12}
        className="w-[calc(100vw-2.5rem)] rounded-xl p-2 motion-reduce:animate-none! md:hidden"
      >
        {[...NAV_LINKS, SIGN_IN].map(({ label, href }) => (
          <DropdownMenuItem
            key={href}
            render={<Link href={href} />}
            className="px-4 py-3 text-base"
          >
            {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
