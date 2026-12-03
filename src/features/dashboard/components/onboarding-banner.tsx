"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CloseCircle, TickCircle } from "iconsax-reactjs";

import onboardingId from "@/assets/dashboard/onboarding-id.png";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
              <h2 className="w-fit text-onboarding-gradient font-dm text-md leading-6 font-semibold">
                Complete Onboarding
              </h2>
              <p className="font-jakarta text-sm leading-6 text-onboarding-text">{message}</p>
            </div>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button
                type="button"
                trailingIcon={<ArrowRight size={16} aria-hidden="true" />}
                className="h-15! shrink-0 gap-2 rounded-lg px-5 text-sm leading-[1.3] font-normal shadow-[0_0_1px_rgb(0_0_0/0.25)] sm:w-[210px]"
              >
                Complete Onboarding
              </Button>
            </DialogTrigger>
            <ProgressCard percent={percent} kycDone={kycDone} setupDone={setupDone} />
          </Dialog>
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
    // Figma "Financial" (420 wide, #F9F9F9, radius 24, padding 8), 38 px from the top-right.
    <DialogContent
      placement="top-right"
      inset={38}
      hideClose
      overlayClassName="bg-overlay-landing backdrop-blur-md"
      className="gap-4 border border-card-border-soft bg-tab-track p-2 sm:max-w-[420px] sm:rounded-[24px]"
    >
      <div className="flex items-center justify-between px-5 pt-3">
        <DialogTitle className="text-lg leading-[22px] font-normal text-text">
          Complete Onboarding
        </DialogTitle>
        <DialogClose
          aria-label="Close"
          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-ink-500 hover:bg-ink-100"
        >
          <CloseCircle size={20} aria-hidden="true" />
        </DialogClose>
      </div>
      <div className="flex flex-col gap-5 rounded-[20px] border border-card-border-soft bg-white py-5">
        <div className="flex items-center gap-9 px-5">
          <div className="flex w-[210px] flex-col gap-3">
            <p className="text-2xl leading-[29px] font-semibold text-black">
              Complete your account setup
            </p>
            <DialogDescription className="text-xs leading-[15px] text-black">
              Verify your account to upgrade to a Tier 2. Unlock splitting and get a dedicated
              account number
            </DialogDescription>
          </div>
          <ProgressRing percent={percent} />
        </div>
        <div aria-hidden="true" className="h-px bg-[#eaeaea]" />
        <ul className="flex flex-col gap-2.5 px-5">
          <Step title="Signup Account" body="Create your Paysplit account" done />
          <Step
            title="Complete KYC"
            body="Verify using a government-issued ID"
            done={kycDone}
            action={
              <Link href="/onboarding/kyc" className={START}>
                Start
              </Link>
            }
          />
          <Step
            title="Setup Checklist"
            body="Add salary source and set your first rule."
            done={setupDone}
            action={
              <DialogClose asChild>
                <button type="button" disabled={!available} onClick={openSetup} className={START}>
                  Start
                </button>
              </DialogClose>
            }
          />
        </ul>
      </div>
    </DialogContent>
  );
}

/** Figma "Start": 29 px tall, padding 6 × 10, radius 8, Primary 500, 14 px medium white. */
const START =
  "inline-flex h-[29px] shrink-0 cursor-pointer items-center rounded-[8px] bg-brand px-2.5 text-sm leading-[17px] font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";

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
    <li className="flex items-center justify-between gap-2 rounded-[20px] border border-card-border-soft bg-white p-4">
      <div className="flex flex-col gap-1.5">
        <p className="text-lg leading-5 font-medium tracking-[0.3px] text-[#121212]">{title}</p>
        <p className="text-sm leading-6 text-text-card-body">{body}</p>
      </div>
      {done ? (
        <span className="flex items-center gap-2.5 rounded-full bg-chip-bg px-3 py-1 text-xs leading-6 tracking-[0.3px] text-chip-text">
          <TickCircle size={20} variant="Bold" aria-hidden="true" className="text-amount-credit" />
          Done
        </span>
      ) : (
        action
      )}
    </li>
  );
}

/** Figma pie: 118 px, #EDF8FF track, Primary 500 slice, the percent in the middle. */
function ProgressRing({ percent }: { percent: number }) {
  const r = 39;
  const c = 2 * Math.PI * r;
  return (
    <div
      role="img"
      aria-label={`${percent}% complete`}
      className="relative flex size-[118px] shrink-0 items-center justify-center"
    >
      <svg viewBox="0 0 118 118" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="59" cy="59" r={r} fill="none" stroke="#edf8ff" strokeWidth="40" />
        <circle
          cx="59"
          cy="59"
          r={r}
          fill="none"
          stroke="var(--color-brand)"
          strokeWidth="40"
          strokeDasharray={`${(percent / 100) * c} ${c}`}
        />
        <circle cx="59" cy="59" r="37" fill="white" />
      </svg>
      <span className="relative font-jakarta text-[17.5px] leading-[1.2] font-medium text-black tabular-nums">
        {percent}%
      </span>
    </div>
  );
}
