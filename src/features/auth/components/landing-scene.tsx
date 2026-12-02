import Image from "next/image";

import heroMacbook from "@/assets/landing/hero-macbook.webp";
import Link from "next/link";
import { Apple, ArrowRight, GooglePlay } from "iconsax-reactjs";

import { BrandMark } from "@/components/layout/brand-mark";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

/**
 * Figma "Landing Page" (1440 × 903): dark hero with the top bar, headline,
 * store badges and the MacBook render. Auth routes render their modal as
 * `children` on top of it (Figma Authentication frames).
 *
 * Measurements are the Figma ones at 1440 wide. The render is positioned in
 * container-query units so it keeps the Figma composition at any desktop width.
 */
export function LandingScene({ children }: { children?: React.ReactNode }) {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden text-white landing-backdrop">
      <TopBar />

      <main className="@container relative flex flex-1 flex-col">
        {/*
         * Figma "MacBook #13", exported at 2x as clipped by the hero: x 80, y 0, 1360 × 801,
         * transparent around the laptop. The source is a q94 WebP master (202 KB, visually
         * lossless vs the 1.4 MB PNG export); next/image serves AVIF/WebP at the viewport width.
         * Below lg there is no design; the render follows the headline instead.
         */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none relative order-last -mt-6 w-[130%] max-w-none -translate-x-[12%]",
            "lg:absolute lg:top-0 lg:left-[5.56cqw] lg:mt-0 lg:w-[94.44cqw] lg:translate-x-0",
          )}
        >
          <Image
            src={heroMacbook}
            alt=""
            preload
            quality={85}
            placeholder="blur"
            sizes="(min-width: 1024px) 95vw, 130vw"
            className="h-auto w-full"
          />
        </div>

        {/* Figma "div.circle-pink": a blurred #121212 ellipse that shades the base of the laptop. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[34.5cqw] left-[calc(50%-25cqw+18cqw)] hidden h-[57.4cqw] w-[50cqw] rounded-full bg-landing-ink/80 blur-[97px] lg:block"
        />

        {/* Figma "Frame 2147224277": x 56, y 170, gap 33. Hero height follows the Figma 801/1440. */}
        <div className="relative px-5 pt-10 pb-16 sm:px-8 lg:min-h-[55.6cqw] lg:px-14 lg:pt-[170px] lg:pb-24">
          {/* Figma box is 493 wide in Arimo; Inter runs ~10% wider, so 560 keeps the same 4 lines. */}
          <div className="flex max-w-[560px] flex-col gap-8">
            <h1 className="text-hero-sm text-white lg:text-hero">
              We automate salary partitions that ignite financial clarity.
            </h1>
            <StoreBadges />
          </div>
        </div>
      </main>

      {children}
    </div>
  );
}

/** Figma "Top bar": 102 high, padding 21 × 50, brand · links · actions. */
function TopBar() {
  return (
    <header className="relative z-10 flex h-[102px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-[50px]">
      <Link
        href="/"
        className="flex items-center gap-[9px] rounded-input text-md font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
      >
        <BrandMark />
        Paysplit
      </Link>

      {/*
       * About / Blog / Contact have no destinations in scope (no marketing pages or URLs
       * in the brief), so they are shown as in Figma but are not links: FIGMA-GAPS G-21.
       */}
      <ul
        aria-label="PaySplit"
        className="hidden items-center gap-10 text-md text-landing-text md:flex"
      >
        <li>About PaySplit</li>
        <li>Blog</li>
        <li>Contact</li>
      </ul>

      <nav aria-label="Account" className="flex items-center gap-2">
        <Link
          href="/login"
          className="inline-flex h-12 items-center gap-2 rounded-lg px-4 text-sm text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:h-15"
        >
          Login
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
        <Button
          asChild
          size="sm"
          className="h-12 rounded-lg px-4 focus-visible:outline-white lg:h-15"
          trailingIcon={<ArrowRight size={16} aria-hidden="true" />}
        >
          <Link href="/signup">Get Started</Link>
        </Button>
      </nav>
    </header>
  );
}

/**
 * Figma "Download our Mobile App". There is no published mobile app or store URL,
 * so the badges are presentational, not links (FIGMA-GAPS G-21).
 */
function StoreBadges() {
  return (
    <div className="flex flex-wrap gap-2" aria-label="Mobile apps" role="group">
      <StoreBadge
        icon={<Apple size={28} variant="Bold" aria-hidden="true" />}
        eyebrow="Download on the"
        store="App Store"
      />
      <StoreBadge
        icon={<GooglePlay size={24} variant="Bold" aria-hidden="true" />}
        eyebrow="Download on the"
        store="Google play"
      />
    </div>
  );
}

function StoreBadge({
  icon,
  eyebrow,
  store,
}: {
  icon: React.ReactNode;
  eyebrow: string;
  store: string;
}) {
  return (
    <div className="flex h-[58px] items-center gap-1.5 rounded-badge bg-landing-ink px-5 py-2.5">
      {icon}
      <div className="flex w-[100px] flex-col">
        <span className="text-[11px] leading-[1.3] text-landing-muted">{eyebrow}</span>
        <span className="text-md font-medium">{store}</span>
      </div>
    </div>
  );
}
