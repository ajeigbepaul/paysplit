"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowDown2, LogoutCurve, Notification, SearchNormal1 } from "iconsax-reactjs";

import { BrandMark } from "@/components/layout/brand-mark";
import { Avatar } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SignOutControl } from "@/features/auth/components/sign-out-control";
import { cn } from "@/lib/utils/cn";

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
  avatarUrl,
}: {
  firstName: string;
  avatarUrl?: string | null;
}) {
  const pathname = usePathname();
  const [signOutOpen, setSignOutOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-card-border-soft bg-surface-raised">
      <div className="flex h-[63px] items-center justify-between gap-4 px-5 sm:px-9">
        <Link
          href="/dashboard"
          className="flex w-[216px] shrink-0 items-center gap-[9px] text-md font-medium text-text"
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

        <div className="flex w-[216px] shrink-0 items-center justify-end gap-3">
          <Link href={"/notifications" as Route} aria-label="Notifications" className={iconButton}>
            <Notification size={20} aria-hidden="true" />
          </Link>
          {/* Global search has no API or design behaviour yet (FIGMA-GAPS G-23). */}
          <button
            type="button"
            aria-label="Search"
            aria-disabled="true"
            className={cn(iconButton, "cursor-not-allowed")}
          >
            <SearchNormal1 size={20} aria-hidden="true" />
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-card-border-soft bg-surface-raised px-3 text-sm text-text transition-colors hover:bg-ink-50"
              aria-label={`Account menu for ${firstName}`}
            >
              <Avatar
                name={firstName}
                src={avatarUrl}
                size="sm"
                decorative
                className="size-[23px] text-[10px]"
              />
              <span className="hidden sm:inline">{firstName}</span>
              <ArrowDown2 size={14} aria-hidden="true" className="sm:hidden" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                destructive
                icon={<LogoutCurve size={18} aria-hidden="true" />}
                onSelect={() => setSignOutOpen(true)}
              >
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <SignOutControl open={signOutOpen} onOpenChange={setSignOutOpen} trigger={null} />
    </header>
  );
}
