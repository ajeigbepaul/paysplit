"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Notification, SearchNormal1 } from "iconsax-reactjs";

import { BrandMark } from "@/components/layout/brand-mark";
import { Avatar } from "@/components/ui/avatar";
import { SignOutControl } from "@/features/auth/components/sign-out-control";
import { cn } from "@/lib/utils/cn";

import { AccountDialog } from "./account-dialog";

/**
 * Primary navigation (Figma "Navigation", 63 high). Labels follow FIGMA-GAPS I-01
 * ("Destinations" where some frames say "My Wallet"). Routes after Dashboard are built
 * in later phases, so their hrefs are not in the typed-route table yet.
 */
const NAV = [
  { label: "Dashboard", href: "/dashboard", match: ["/dashboard", "/onboarding", "/welcome"] },
  { label: "Transactions", href: "/transactions", match: ["/transactions"] },
  { label: "Destinations", href: "/destinations", match: ["/destinations"] },
  { label: "Split Rules", href: "/split-rules", match: ["/split-rules"] },
] as const;

const iconButton =
  "inline-flex size-10 items-center justify-center rounded-lg border border-card-border-soft bg-surface-raised text-text transition-colors hover:bg-ink-50";

export function AppHeader({
  firstName,
  fullName,
  avatarUrl,
}: {
  firstName: string;
  /** For the account modal; falls back to the first name. */
  fullName?: string;
  avatarUrl?: string | null;
}) {
  const pathname = usePathname();
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-card-border-soft bg-surface-raised">
      <div className="flex h-[63px] items-center justify-between gap-3 px-4 sm:gap-4 sm:px-9">
        <Link
          href="/dashboard"
          className="flex shrink-0 items-center gap-[9px] text-md font-medium text-text md:w-[216px]"
        >
          <BrandMark />
          Paysplit
        </Link>

        <nav aria-label="Primary" className="hidden h-full md:block">
          <ul className="flex h-full items-stretch">
            {NAV.map((item) => {
              const active = item.match.some(
                (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
              );
              return (
                <li key={item.href} className="flex">
                  <Link
                    href={item.href as Route}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex items-center px-3 text-sm text-text",
                      active
                        ? "font-semibold after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:bg-brand"
                        : "hover:text-text-muted",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center justify-end gap-2 sm:gap-3 md:w-[216px]">
          <Link href={"/notifications" as Route} aria-label="Notifications" className={iconButton}>
            <Notification size={20} aria-hidden="true" />
          </Link>
          {/* Global search has no API or design behaviour yet (FIGMA-GAPS G-23). */}
          <button
            type="button"
            aria-label="Search"
            aria-disabled="true"
            className={cn(iconButton, "hidden cursor-not-allowed sm:inline-flex")}
          >
            <SearchNormal1 size={20} aria-hidden="true" />
          </button>
          {/* Figma: the profile button opens the account modal (top-right). */}
          <button
            type="button"
            onClick={() => setAccountOpen(true)}
            aria-haspopup="dialog"
            aria-label={`Account details for ${firstName}`}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[12px] border border-card-border-soft bg-surface-raised px-3 text-sm text-text transition-colors hover:bg-ink-50"
          >
            <Avatar
              name={firstName}
              src={avatarUrl}
              size="sm"
              decorative
              className="size-[23px] text-[10px]"
            />
            <span className="hidden sm:inline">{firstName}</span>
          </button>
        </div>
      </div>
      {/* Below md the primary nav moves to a scrollable row under the bar (not in Figma, G-55). */}
      <nav aria-label="Primary" className="border-t border-card-border-soft md:hidden">
        <ul className="flex h-11 [scrollbar-width:none] items-stretch gap-1 overflow-x-auto px-2">
          {NAV.map((item) => {
            const active = item.match.some(
              (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
            );
            return (
              <li key={item.href} className="flex shrink-0">
                <Link
                  href={item.href as Route}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex items-center px-3 text-sm whitespace-nowrap text-text",
                    active &&
                      "font-semibold after:absolute after:inset-x-2 after:bottom-0 after:h-[3px] after:bg-brand",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <AccountDialog
        open={accountOpen}
        onOpenChange={setAccountOpen}
        fullName={fullName ?? firstName}
        avatarUrl={avatarUrl}
        onSignOut={() => setSignOutOpen(true)}
      />
      <SignOutControl open={signOutOpen} onOpenChange={setSignOutOpen} trigger={null} />
    </header>
  );
}
