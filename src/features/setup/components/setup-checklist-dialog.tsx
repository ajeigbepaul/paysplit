"use client";

import Image from "next/image";
import { useState } from "react";
import { Briefcase, DocumentText, Share, WalletMoney } from "iconsax-reactjs";

import headerArt from "@/assets/setup/modal-header.svg";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { SETUP_STEPS, type SetupStep } from "@/features/onboarding/schemas";
import { cn } from "@/lib/utils/cn";

import { BeneficiaryStep, IncomeStep, RuleStep, WalletStep } from "./setup-steps";
import type { SetupData } from "./types";

const STEP_META: Record<SetupStep, { title: string; hint: string; Icon: typeof Briefcase }> = {
  income: { title: "Income", hint: "Salary Info", Icon: Briefcase },
  wallet: { title: "Wallets", hint: "Savings Pocket", Icon: WalletMoney },
  beneficiary: { title: "Recipients", hint: "Beneficiary", Icon: DocumentText },
  splitRule: { title: "Rules", hint: "Split Strategy", Icon: Share },
};

/**
 * Figma "Configure your Salary Partitions" (678 wide): a 4-step setup checklist that
 * opens on the dashboard until `onboarding.setupChecklist.completed`. It starts on the
 * first step the API has not ticked off; steps already done can be revisited.
 * Figma's "Complete 5 steps" and the faded "Link Account" step are an abandoned fifth
 * step (linking bank accounts is out of scope in the PRD): FIGMA-GAPS G-28.
 */
export function SetupChecklistDialog({
  data,
  defaultOpen,
  open: controlledOpen,
  onOpenChange,
}: {
  data: SetupData;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen ?? false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = (next: boolean) => {
    setUncontrolledOpen(next);
    onOpenChange?.(next);
  };

  const firstOpen = SETUP_STEPS.findIndex((step) => !data.checklist[step]);
  const [index, setIndex] = useState(firstOpen === -1 ? 0 : firstOpen);
  const [created, setCreated] = useState<{ walletId?: string; beneficiaryId?: string }>({});

  const step = SETUP_STEPS[index] ?? "income";
  const next = () => setIndex((i) => Math.min(i + 1, SETUP_STEPS.length - 1));
  const back = () => setIndex((i) => Math.max(i - 1, 0));
  const finish = () => setOpen(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        hideClose
        overlayClassName="bg-overlay-landing backdrop-blur-md"
        className="gap-0 overflow-x-hidden p-0 sm:max-w-[678px] sm:rounded-modal [&_span.text-error-text[aria-hidden=true]]:text-inherit"
      >
        <div className="relative px-6 pt-10 text-center">
          <Image
            src={headerArt}
            alt=""
            aria-hidden="true"
            unoptimized
            className="pointer-events-none absolute inset-x-0 top-0 h-[120px] w-full object-cover select-none"
          />
          <DialogTitle className="relative text-2xl leading-8 font-medium tracking-[-0.01em] text-text">
            Configure your Salary Partitions
          </DialogTitle>
          <DialogDescription className="relative mt-1 text-sm leading-5 text-text-table-header">
            Complete {SETUP_STEPS.length} steps to activate automated payroll distribution.
          </DialogDescription>
          <SetupStepper current={index} done={data.checklist} />
        </div>

        {step === "income" && <IncomeStep data={data} onNext={next} />}
        {step === "wallet" && (
          <WalletStep
            categories={data.categories}
            done={data.checklist.wallet}
            onBack={back}
            onNext={(walletId) => {
              if (walletId) setCreated((c) => ({ ...c, walletId }));
              next();
            }}
          />
        )}
        {step === "beneficiary" && (
          <BeneficiaryStep
            data={data}
            onBack={back}
            onNext={(beneficiaryId) => {
              if (beneficiaryId) setCreated((c) => ({ ...c, beneficiaryId }));
              next();
            }}
          />
        )}
        {step === "splitRule" && <RuleStep data={data} created={created} onDone={finish} />}
      </DialogContent>
    </Dialog>
  );
}

/**
 * 48 px icon tiles joined by lines: done and current tiles are blue, upcoming ones are
 * outlined grey; the line out of the current step is half blue, ending in a dot.
 */
function SetupStepper({ current, done }: { current: number; done: SetupData["checklist"] }) {
  return (
    <ol aria-label="Setup progress" className="relative mx-auto mt-6 flex w-full max-w-[496px]">
      {SETUP_STEPS.map((id, i) => {
        const { title, hint, Icon } = STEP_META[id];
        const active = i <= current;
        const state = i === current ? "current step" : done[id] ? "completed" : "not started";
        return (
          <li
            key={id}
            aria-current={i === current ? "step" : undefined}
            className="relative flex flex-1 flex-col items-center"
          >
            {i < SETUP_STEPS.length - 1 && (
              <span
                aria-hidden="true"
                className="absolute top-6 left-[calc(50%+24px)] h-0.5 w-[calc(100%-48px)] -translate-y-1/2 bg-setup-connector"
              >
                {i < current && <span className="absolute inset-0 bg-brand" />}
                {i === current && (
                  <span className="absolute inset-y-0 left-0 w-1/2 bg-brand">
                    <span className="absolute top-1/2 -right-1 size-2 -translate-y-1/2 rounded-full bg-brand" />
                  </span>
                )}
              </span>
            )}
            <span
              aria-hidden="true"
              className={cn(
                "flex size-12 items-center justify-center rounded-[12px]",
                active
                  ? "bg-setup-step-active text-brand"
                  : "border border-setup-step-border bg-white text-setup-step-border",
              )}
            >
              <Icon size={24} variant="Bold" />
            </span>
            <span className="mt-2 text-md leading-6 text-text">{title}</span>
            <span
              className={cn(
                "text-xs leading-4",
                i === current ? "text-black" : "text-text-table-header",
              )}
            >
              {hint}
            </span>
            <span className="sr-only">, {state}</span>
          </li>
        );
      })}
    </ol>
  );
}
