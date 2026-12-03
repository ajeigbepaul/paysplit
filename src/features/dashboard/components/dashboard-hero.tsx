import type { Category } from "@/features/categories/schemas";
import type { Notification } from "@/features/notifications/schemas";

import { greeting, longDate } from "../view";
import { HeroActions } from "./hero-actions";
import { NotificationStack } from "./notification-stack";

/**
 * Figma dashboard hero (1440 × 341): a black band lit by two blue glows, the greeting
 * and date bottom-left, the notification card stack in the middle (clipped by the band),
 * and Export / Create Wallet bottom-right.
 */
export function DashboardHero({
  firstName,
  notifications,
  categories,
  now,
}: {
  firstName: string;
  notifications: Notification[];
  categories: Category[];
  now: Date;
}) {
  const { weekday, date } = longDate(now);
  return (
    <section
      aria-label="Overview"
      className="relative isolate overflow-hidden px-5 pt-10 pb-5 text-white dashboard-hero sm:px-9 lg:h-[341px] lg:pt-0"
    >
      <NotificationStack notifications={notifications} />
      <div className="relative z-10 flex h-full flex-col justify-end gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="font-arimo text-[30px] leading-[36px] font-normal text-white sm:text-[38px] sm:leading-[44px]">
            {greeting(now)}, {firstName}!
          </h1>
          <p className="text-md leading-[19px] text-white/70">
            <span className="font-medium text-white">{weekday},</span> {date}
          </p>
        </div>
        <HeroActions categories={categories} />
      </div>
    </section>
  );
}
