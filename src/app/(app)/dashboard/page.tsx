import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { displayFirstName, getCurrentUser } from "@/features/auth/get-current-user";
import { BalanceSummary } from "@/features/dashboard/components/balance-summary";
import { CashFlowCard } from "@/features/dashboard/components/cash-flow-card";
import { DashboardHero } from "@/features/dashboard/components/dashboard-hero";
import { OnboardingBanner } from "@/features/dashboard/components/onboarding-banner";
import { RecentActivity } from "@/features/dashboard/components/recent-activity";
import { SalaryPartitionCard } from "@/features/dashboard/components/salary-partition-card";
import { StatCards } from "@/features/dashboard/components/stat-cards";
import { WalletsCard } from "@/features/dashboard/components/wallets-card";
import { getDashboardData, RECENT_LIMIT } from "@/features/dashboard/get-dashboard-data";
import { setupChecklistSchema } from "@/features/onboarding/schemas";
import { SetupChecklistProvider } from "@/features/setup/components/setup-checklist-provider";
import { getSetupData } from "@/features/setup/get-setup-data";
import { getCategories } from "@/lib/api/reference";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <main>
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard />
      </Suspense>
    </main>
  );
}

/**
 * Figma "Dashboard" (1440): hero, onboarding banner (until onboarding is complete),
 * balance and stat cards, then one 32 px-radius panel with the cash-flow chart and
 * salary partition above recent activity and wallets.
 */
async function Dashboard() {
  const [me, data, categories] = await Promise.all([
    getCurrentUser("/dashboard"),
    getDashboardData(),
    getCategories(),
  ]);
  const { summary } = data;
  const onboarding = summary.onboarding ?? me.onboarding;
  const checklist = onboarding?.setupChecklist ?? setupChecklistSchema.parse({});
  const setup = checklist.completed ? null : await getSetupData(checklist).catch(() => null);
  const firstName = summary.firstName?.trim() || displayFirstName(me);
  const fullName = [me.user.firstName, me.user.lastName].filter(Boolean).join(" ") || firstName;

  return (
    <SetupChecklistProvider data={setup}>
      <DashboardHero
        firstName={firstName}
        notifications={data.notifications}
        categories={categories}
        now={new Date()}
      />
      <OnboardingBanner onboarding={onboarding} />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 px-5 pt-5 sm:px-9 md:grid-cols-3 xl:grid-cols-[1fr_repeat(3,minmax(0,293px))] xl:items-end">
        <div className="md:col-span-3 xl:col-span-1">
          <BalanceSummary
            account={summary.salaryAccount}
            fullName={fullName}
            avatarUrl={me.user.profileImageUrl}
          />
        </div>
        <StatCards summary={summary} />
      </div>

      <div className="m-3 grid grid-cols-[minmax(0,1fr)] gap-4 rounded-[32px] border border-card-border-soft bg-white p-2 sm:m-5 sm:p-4 lg:grid-cols-[minmax(0,1fr)_420px]">
        <CashFlowCard initial={data.cashFlow} />
        <SalaryPartitionCard partition={summary.partition} />
        <RecentActivity initial={data.recent} limit={RECENT_LIMIT} />
        <WalletsCard wallets={data.wallets} categories={categories} />
      </div>
    </SetupChecklistProvider>
  );
}

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your dashboard" className="flex flex-col gap-5">
      <Skeleton className="h-[341px] rounded-none" />
      <div className="grid gap-5 px-5 sm:px-9 md:grid-cols-4">
        <Skeleton className="h-[168px] rounded-[20px]" />
        <Skeleton className="h-[168px] rounded-[20px]" />
        <Skeleton className="h-[168px] rounded-[20px]" />
        <Skeleton className="h-[168px] rounded-[20px]" />
      </div>
      <Skeleton className="mx-5 h-[766px] rounded-[32px]" />
    </div>
  );
}
