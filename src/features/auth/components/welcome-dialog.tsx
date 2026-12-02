"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import welcomeBadge from "@/assets/welcome/welcome-badge.webp";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useRouteDialogOpen } from "@/features/auth/components/auth-dialog";

const steps = [
  { step: "Step 1", title: "Profile & Identity Verification", body: "Biometric liveness" },
  { step: "Step 2", title: "Setup Checklist", body: "Income, vaults & rules" },
] as const;

/**
 * Figma "Welcome to PaySplit, Paul" (Authentication frame 5), shown once signup
 * completes. 803 wide, radius 20, no close button: the two actions are the way out.
 * Dismissing it (Esc, overlay) goes to the dashboard, the same as "Go to Dashboard".
 */
export function WelcomeDialog({ firstName }: { firstName: string }) {
  const router = useRouter();
  const open = useRouteDialogOpen();

  return (
    <Dialog open={open} onOpenChange={(next) => !next && router.push("/dashboard")}>
      <DialogContent
        hideClose
        overlayClassName="bg-overlay-landing backdrop-blur-md"
        className="gap-0 overflow-hidden p-0 sm:max-w-[803px] sm:rounded-modal"
      >
        {/* Figma "Badge 2": light rays behind a check badge, exported 2x from the frame. */}
        <div className="relative">
          <Image
            src={welcomeBadge}
            alt=""
            aria-hidden="true"
            preload
            placeholder="empty"
            sizes="(min-width: 640px) 803px, 200vw"
            className="pointer-events-none absolute top-0 left-1/2 h-auto w-[200%] max-w-none -translate-x-1/2 select-none sm:w-full"
          />
          {/*
           * Figma "Content": 24 padding around the 221 px badge area (269 of the 803 width).
           * Phones show the art at 2x so the badge stays legible; the spacer scales with it.
           */}
          <div aria-hidden="true" className="aspect-[803/538] sm:aspect-[803/269]" />

          {/* Figma "_Modal header": padding 24 24 0, then a 20 px bottom spacer. */}
          <div className="relative flex flex-col gap-4 px-6 pt-6 pb-5">
            <div className="flex flex-col items-center gap-1 text-center">
              <DialogTitle className="text-2xl leading-7 font-medium text-ink-900">
                Welcome to PaySplit, {firstName}
              </DialogTitle>
              <DialogDescription className="max-w-[511px] text-sm text-text-muted">
                Your account and security credentials are confirmed. Let’s personalize your profile
                and set up your salary partitions in under 3 minutes.
              </DialogDescription>
            </div>

            <ul className="grid gap-4 sm:grid-cols-2">
              {steps.map(({ step, title, body }) => (
                <li
                  key={step}
                  className="flex flex-col gap-3 rounded-[20px] border border-card-border-soft bg-surface-raised p-4"
                >
                  <span className="flex w-fit items-center gap-1.5 rounded-full bg-chip-bg px-3 py-1 text-xs leading-6 tracking-[0.3px] text-chip-text">
                    <StepStar />
                    {step}
                  </span>
                  <div className="flex flex-col gap-2 px-2">
                    <h3 className="text-lg leading-5 font-semibold tracking-[0.3px] text-landing-ink">
                      {title}
                    </h3>
                    <p className="text-sm leading-6 text-text-card-body">{body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Figma "_Modal actions": full-width divider, two 60 px buttons. */}
        <div className="mt-auto grid gap-3 border-t border-border p-6 sm:mt-0 sm:grid-cols-2">
          <Button
            asChild
            variant="ghost"
            className="h-15! rounded-lg border border-border-input bg-surface-raised font-normal text-ink-700 shadow-xs hover:bg-ink-50"
          >
            <Link href="/dashboard">Go to Dashboard</Link>
          </Button>
          <Button asChild className="h-15! rounded-lg">
            <Link href="/onboarding/kyc">Continue to KYC</Link>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Figma "Star 1": a plain solid five-point star (Iconsax's star has a cut line). */
function StepStar() {
  return (
    <svg viewBox="0 0 24 24" className="size-3.5 shrink-0" fill="currentColor" aria-hidden="true">
      <path d="M12 2.5l2.94 5.96 6.56.95-4.75 4.63 1.12 6.54L12 17.49l-5.87 3.09 1.12-6.54L2.5 9.41l6.56-.95L12 2.5z" />
    </svg>
  );
}
