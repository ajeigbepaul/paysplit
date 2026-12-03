import type { Route } from "next";
import Link from "next/link";
import {
  Activity,
  Airplane,
  ArrowRight2,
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

import { Button } from "@/components/ui/button";
import type { Category } from "@/features/categories/schemas";
import type { Wallet } from "@/features/wallets/schemas";
import { formatKobo, type Kobo } from "@/lib/money";

import { CreateWalletDialog } from "./create-wallet-dialog";

/** Icon per category slug (Figma: Vacation ✈︎, Emergency pulse, Investment bag). */
const CATEGORY_ICONS: Record<string, Icon> = {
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

/** The API sends `accentHex`; fall back to the token for the colour name. */
function accent(wallet: Wallet): string {
  const hex = (wallet as { accentHex?: unknown }).accentHex;
  if (typeof hex === "string" && /^#[0-9a-f]{6}$/i.test(hex)) return hex;
  return `var(--color-wallet-${wallet.accentColor ?? "blue"})`;
}

/**
 * Figma "Wallets": up to three wallet cards stacked like cards in a wallet (each 115
 * tall, 71 apart), tinted with the wallet's accent colour, with its category icon,
 * name, category and balance. Empty: "No wallet yet" and Create Wallet.
 */
export function WalletsCard({
  wallets,
  categories,
}: {
  wallets: Wallet[] | null;
  categories: Category[];
}) {
  const shown = (wallets ?? []).slice(0, 3);
  return (
    <section
      aria-labelledby="wallets-title"
      className="flex min-h-[255px] flex-col overflow-hidden rounded-[24px] border border-card-border-soft bg-tab-track p-2"
    >
      <h2 id="wallets-title" className="px-4 pt-3 pb-4 text-lg leading-[22px] text-text">
        <Link
          href={"/destinations" as Route}
          className="flex items-center justify-between hover:underline"
        >
          Wallets
          <ArrowRight2 size={18} aria-hidden="true" />
        </Link>
      </h2>

      {wallets === null ? (
        <p className="m-auto px-6 text-center text-sm text-text-muted">
          We couldn’t load your wallets. Please refresh to try again.
        </p>
      ) : shown.length === 0 ? (
        <div className="m-auto flex flex-col items-center gap-2 px-6 pb-6 text-center">
          <p className="text-xl leading-7 text-text">No wallet yet</p>
          <p className="max-w-[260px] text-sm text-text">
            You have no wallet to display yet. Create a wallet
          </p>
          <CreateWalletDialog
            categories={categories}
            trigger={
              <Button size="sm" className="mt-1 h-8! rounded-md px-3 text-sm">
                Create Wallet
              </Button>
            }
          />
        </div>
      ) : (
        <ul className="flex flex-col pb-1">
          {shown.map((wallet, i) => {
            const color = accent(wallet);
            const WalletIcon = CATEGORY_ICONS[wallet.category?.slug ?? ""] ?? CategoryIcon;
            return (
              <li
                key={wallet.id}
                style={{
                  backgroundImage: `linear-gradient(to bottom, color-mix(in srgb, ${color} 12%, white), color-mix(in srgb, ${color} 0%, transparent))`,
                }}
                className={`relative rounded-[22px] bg-tab-track ${i > 0 ? "-mt-[44px]" : ""}`}
              >
                <Link
                  href={`/destinations/wallets/${wallet.id}` as Route}
                  className="flex h-[115px] items-start gap-4 p-4 hover:opacity-90"
                >
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: color }}
                    className="flex size-[39px] shrink-0 items-center justify-center rounded-[6px] text-white"
                  >
                    <WalletIcon size={24} />
                  </span>
                  <span className="flex flex-1 flex-col">
                    <span className="text-sm leading-[17px] font-medium text-black">
                      {wallet.name}
                    </span>
                    <span className="mt-1 text-xs leading-[15px] text-text-table-header">
                      {wallet.category?.name ?? "Wallet"}
                    </span>
                  </span>
                  <span className="text-lg leading-[22px] text-text tabular-nums">
                    {formatKobo((wallet.balance ?? 0) as Kobo, { decimals: "auto" })}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
