import type { Route } from "next";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import {
  Activity,
  Airplane,
  ArrowRight,
  Bag2,
  Category as CategoryIcon,
  Coffee,
  Flash,
  House,
  Moneys,
  People,
  Receipt1,
  Teacher,
  type Icon,
} from "iconsax-reactjs";

import { walletProgress, type Wallet } from "@/features/wallets/schemas";
import { formatKobo, type Kobo } from "@/lib/money";

/** Icon per category slug (Figma: Vacation ✈︎, Emergency pulse, Investment bag). */
export const CATEGORY_ICONS: Record<string, Icon> = {
  emergency: Activity,
  savings: Moneys,
  vacation: Airplane,
  investment: Bag2,
  "rent-housing": House,
  "food-drinks": Coffee,
  "family-support": People,
  "tax-compliance": Receipt1,
  education: Teacher,
  utilities: Flash,
};

/** The wallet's accent: the API's hex, else the token for its colour name. */
export function walletAccent(wallet: Pick<Wallet, "accentHex" | "accentColor">): string {
  const hex = wallet.accentHex;
  if (typeof hex === "string" && /^#[0-9a-f]{6}$/i.test(hex)) return hex;
  return `var(--color-wallet-${wallet.accentColor ?? "blue"})`;
}

export function WalletIconTile({ wallet, size = 52.67 }: { wallet: Wallet; size?: number }) {
  const WalletIcon = CATEGORY_ICONS[wallet.category?.slug ?? ""] ?? CategoryIcon;
  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: walletAccent(wallet), width: size, height: size }}
      className="flex shrink-0 items-center justify-center rounded-[7.9px] text-white"
    >
      <WalletIcon size={Math.round(size * 0.7)} />
    </span>
  );
}

/**
 * Figma target bar: a 26 px track (#ECECEC at 67 %, radius 8), a #121212 fill with
 * 3 px #272727 diagonal stripes, and a 41 px knob (#121212 ring) at the end of the fill.
 */
export function TargetBar({ percent, label }: { percent: number; label: string }) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      className="relative flex h-[41px] w-full items-center"
    >
      <div className="h-[26px] w-full overflow-hidden rounded-[8px] bg-[rgb(236_236_236/0.67)]">
        <div
          className="h-full rounded-l-[8px] bg-[repeating-linear-gradient(45deg,#121212_0_8px,#272727_8px_11px)]"
          style={{ width: `${clamped}%` }}
        />
      </div>
      <span
        aria-hidden="true"
        style={{ left: `clamp(0px, calc(${clamped}% - 20.5px), calc(100% - 41px))` }}
        className="absolute top-0 size-[41px] rounded-full border border-[#121212] bg-[radial-gradient(circle_at_62%_45%,#ffffff_0%,#e2e2e2_40%,#6b6b6b_100%)] shadow-[0_0_1px_rgb(0_0_0/0.25)]"
      />
    </div>
  );
}

/**
 * Figma wallet card (Destinations → Wallets): a card washed with the wallet's accent,
 * icon tile, name and category, balance, target and progress, a dashed rule, the
 * created date and "View wallet →".
 */
export function WalletCard({ wallet }: { wallet: Wallet }) {
  const accent = walletAccent(wallet);
  const progress = walletProgress(wallet);
  const created = wallet.createdAt ? format(parseISO(wallet.createdAt), "MMM d yyyy") : null;
  const href = `/destinations/wallets/${wallet.id}` as Route;

  return (
    // Figma "Card and balance": padding 30, gap 34, radius 20, accent tint → transparent.
    <article
      style={{
        backgroundImage: `linear-gradient(180deg, color-mix(in srgb, ${accent} 10%, white) 0%, color-mix(in srgb, ${accent} 0%, transparent) 100%)`,
      }}
      className="relative flex flex-col gap-[34px] rounded-[20px] p-[30px]"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-[9px]">
          <WalletIconTile wallet={wallet} />
          <div className="flex min-w-0 flex-col gap-1">
            <h3 className="truncate text-md leading-[19px] font-medium text-black">
              {wallet.name}
            </h3>
            <p className="text-xs leading-[15px] text-text-table-header">
              {wallet.category?.name ?? "Wallet"}
            </p>
          </div>
        </div>
        <p className="shrink-0 text-[28px] leading-[34px] font-normal text-text tabular-nums">
          {formatKobo((wallet.balance ?? 0) as Kobo, { decimals: "auto" })}
        </p>
      </div>

      <div className="flex flex-col">
        <div className="flex items-center justify-between gap-12 text-xs leading-[15px]">
          <span className="font-medium text-[#696969]">
            {wallet.targetAmount
              ? `Target: ${formatKobo(wallet.targetAmount as Kobo, { decimals: "auto" })}`
              : "No target"}
          </span>
          {progress !== null && (
            <span className="font-semibold text-black tabular-nums">{Math.round(progress)}%</span>
          )}
        </div>
        {progress !== null ? (
          <TargetBar percent={progress} label={`${wallet.name} target progress`} />
        ) : (
          <div className="h-[41px]" aria-hidden="true" />
        )}
      </div>

      <div className="flex flex-col gap-5">
        <div aria-hidden="true" className="border-t border-dashed border-[#e7e7f4]" />
        <div className="flex items-center justify-between gap-6">
          <p className="flex gap-2 font-switzer text-sm leading-[1.5] text-[#727272]">
            <span>Created:</span>
            <span>{created ?? "—"}</span>
          </p>
          <Link
            href={href}
            className="flex items-center gap-1 rounded-[56px] px-3 py-2 font-switzer text-xs leading-[1.4] font-medium text-[#121212] after:absolute after:inset-0 after:rounded-[20px] hover:bg-white/60"
          >
            View wallet
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
