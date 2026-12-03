"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, TickCircle } from "iconsax-reactjs";

import onboardingId from "@/assets/dashboard/onboarding-id.png";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Onboarding } from "@/features/onboarding/schemas";
import { useSetupChecklist } from "@/features/setup/components/setup-checklist-provider";
import { mapKycStatus } from "@/features/kyc/status";

/**
 * Figma "Complete Onboarding" banner (new-user dashboard) and its progress card
 * ("Complete your account setup", % ring, Signup / KYC / Setup Checklist). Shown until
 * `onboarding.progress.percent` reaches 100.
 */
export function OnboardingBanner({ onboarding }: { onboarding: Onboarding | undefined }) {
  const percent = Math.round(onboarding?.progress?.percent ?? 0);
  const kycDone = mapKycStatus(onboarding?.kycStatus) === "approved";
  const setupDone = onboarding?.setupChecklist?.completed === true;
  if (percent >= 100 || (kycDone && setupDone)) return null;

  const message = kycDone
    ? "Add your salary source and set your first rule to start splitting your salary."
    : "Verify your account to unlock splitting and get a dedicated account number";

  return (
    <div className="px-5 pt-5 sm:px-9">
      {/* Figma "Section Header": white strip, 16 × 28 padding, #E4E4E4 bottom rule. */}
      <section
        aria-label="Complete onboarding"
        className="border-b border-card-border-soft bg-white px-0 py-4 sm:px-7"
      >
        <div className="flex flex-col gap-4 rounded-[20px] border-[0.5px] border-brand bg-[linear-gradient(90deg,rgb(255_255_255/0.05)_0%,rgb(51_167_245/0.05)_100%),#fff] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <Image
              src={onboardingId}
              alt=""
              aria-hidden="true"
              width={38}
              height={48}
              className="h-12 w-[38px] shrink-0"
            />
            <div className="flex flex-col justify-center">
              <h2 className="w-fit text-onboarding-gradient text-md leading-6 font-semibold">
                Complete Onboarding
              </h2>
              <p className="text-sm leading-6 text-onboarding-text">{message}</p>
            </div>
          </div>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                type="button"
                trailingIcon={<ArrowRight size={16} aria-hidden="true" />}
                className="h-15! shrink-0 gap-2 rounded-lg px-5 text-sm leading-[1.3] font-normal shadow-[0_0_1px_rgb(0_0_0/0.25)] sm:w-[210px]"
              >
                Complete Onboarding
              </Button>
            </PopoverTrigger>
            <ProgressCard percent={percent} kycDone={kycDone} setupDone={setupDone} />
          </Popover>
        </div>
      </section>
    </div>
  );
}

function ProgressCard({
  percent,
  kycDone,
  setupDone,
}: {
  percent: number;
  kycDone: boolean;
  setupDone: boolean;
}) {
  const { openSetup, available } = useSetupChecklist();
  return (
    <PopoverContent
      align="end"
      aria-label="Complete onboarding"
      className="w-[420px] rounded-[20px] border-card-border-soft bg-tab-track p-2"
    >
      <p className="px-4 pt-3 pb-4 text-lg text-text">Complete Onboarding</p>
      <div className="rounded-[18px] border border-card-border-soft bg-white">
        <div className="flex items-center gap-4 border-b border-card-border-soft p-5">
          <div className="flex-1">
            <h2 className="text-[26px] leading-[30px] font-semibold text-black">
              Complete your account setup
            </h2>
            <p className="mt-3 text-xs leading-[15px] text-black">
              Verify your account to upgrade to a Tier 2. Unlock splitting and get a dedicated
              account number
            </p>
          </div>
          <ProgressRing percent={percent} />
        </div>
        <ul className="flex flex-col gap-3 p-5">
          <Step title="Signup Account" body="Create your Paysplit account" done />
          <Step
            title="Complete KYC"
            body="Verify using a government-issued ID"
            done={kycDone}
            action={
              <Button asChild size="sm" className="h-8! rounded-md px-3">
                <Link href="/onboarding/kyc">Start</Link>
              </Button>
            }
          />
          <Step
            title="Setup Checklist"
            body="Add salary source and set your first rule."
            done={setupDone}
            action={
              <Button
                type="button"
                size="sm"
                disabled={!available}
                onClick={openSetup}
                className="h-8! rounded-md px-3"
              >
                Start
              </Button>
            }
          />
        </ul>
      </div>
    </PopoverContent>
  );
}

function Step({
  title,
  body,
  done,
  action,
}: {
  title: string;
  body: string;
  done: boolean;
  action?: React.ReactNode;
}) {
  return (
    <li className="flex items-center justify-between gap-4 rounded-[20px] border border-card-border-soft px-4 py-3">
      <div>
        <p className="text-lg leading-7 text-text">{title}</p>
        <p className="text-sm leading-5 text-text-card-body">{body}</p>
      </div>
      {done ? (
        <span className="flex items-center gap-2 rounded-full bg-chip-bg px-3 py-1.5 text-sm text-chip-text">
          <TickCircle size={18} variant="Bold" aria-hidden="true" className="text-amount-credit" />
          Done
        </span>
      ) : (
        action
      )}
    </li>
  );
}

/** Figma 34% ring: Primary 500 arc on a #EAF6FF track, number in the middle. */
function ProgressRing({ percent }: { percent: number }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  return (
    <div
      role="img"
      aria-label={`${percent}% complete`}
      className="relative flex size-[118px] shrink-0 items-center justify-center"
    >
      <svg viewBox="0 0 118 118" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="59" cy="59" r={r} fill="none" stroke="var(--color-kyc-tint)" strokeWidth="22" />
        <circle
          cx="59"
          cy="59"
          r={r}
          fill="none"
          stroke="var(--color-brand)"
          strokeWidth="22"
          strokeDasharray={`${(percent / 100) * c} ${c}`}
        />
      </svg>
      <span className="relative text-lg text-black tabular-nums">{percent}%</span>
    </div>
  );
}
