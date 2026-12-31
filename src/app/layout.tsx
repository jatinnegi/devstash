import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "next-themes";

import { BrowserThemeColor } from "@/components/layout/BrowserThemeColor";
import { Toaster } from "@/components/ui/sonner";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "DevStash",
  description: "A developer knowledge hub for snippets, commands, prompts, notes, files, images and links.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased motion-safe:scroll-smooth`}
      // Only links within a page scroll smoothly: Next.js turns it off while changing pages.
      data-scroll-behavior="smooth"
      // The theme class is set before React hydrates.
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        {/* `color-scheme` comes from globals.css. */}
        <ThemeProvider attribute="class" enableColorScheme={false} disableTransitionOnChange>
          <BrowserThemeColor />
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
