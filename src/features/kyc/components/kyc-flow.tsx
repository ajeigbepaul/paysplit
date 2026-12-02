"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft2, ArrowRight2, TickCircle } from "iconsax-reactjs";

import idIllustration from "@/assets/kyc/id-illustration.webp";
import type { Country } from "@/features/kyc/schemas";
import { cn } from "@/lib/utils/cn";

import { IdentityApprovedDialog } from "./identity-approved-dialog";
import { IdentityStep } from "./identity-step";
import { LivenessStep } from "./liveness-step";
import { ProfileStep } from "./profile-step";
import type { KycView } from "./types";

const STEPS = [
  {
    key: "profile",
    label: "Profile Basics",
    hint: "We’ll use this number for verification and messages about your account.",
  },
  {
    key: "identity",
    label: "Identity Verification",
    hint: "Your ID number is encrypted and sent only to the verification provider.",
  },
  {
    key: "liveness",
    label: "Biometrics Liveness",
    hint: "We match your selfie to your ID to confirm it’s really you.",
  },
] as const;

type StepKey = (typeof STEPS)[number]["key"];

/**
 * Figma "Complete KYC": a 1400-wide panel with the step list on the left (492) and the
 * current step on the right (860). The server decides the furthest step from
 * `GET /kyc/status`; "Previous" lets the user look back at (and redo) earlier steps.
 */
export function KycFlow({ view, countries }: { view: KycView; countries: Country[] }) {
  const furthest: StepKey = view.approved ? "liveness" : view.currentStep;
  const furthestIndex = STEPS.findIndex((s) => s.key === furthest);
  const [shown, setShown] = useState<StepKey>(furthest);
  // A server refresh after a successful step moves the user forward.
  const [lastFurthest, setLastFurthest] = useState(furthest);
  if (lastFurthest !== furthest) {
    setLastFurthest(furthest);
    setShown(furthest);
  }
  const shownIndex = STEPS.findIndex((s) => s.key === shown);
  const previous = shownIndex > 0 ? STEPS[shownIndex - 1] : undefined;
  const next = shownIndex < furthestIndex ? STEPS[shownIndex + 1] : undefined;

  return (
    <div className="flex flex-col gap-4 rounded-panel border border-card-border-soft bg-surface-raised p-3 sm:px-4 sm:pt-4 sm:pb-5 lg:flex-row">
      {/* Figma left card: illustration, steps, helper text. */}
      <aside className="flex flex-col items-center gap-6 rounded-[20px] bg-gradient-to-b from-kyc-tint to-kyc-tint/0 p-2.5 pb-8 lg:w-[492px] lg:shrink-0 lg:gap-[50px]">
        <div className="flex h-[120px] items-center justify-center lg:h-40">
          <Image
            src={idIllustration}
            alt=""
            aria-hidden="true"
            className="size-[108px] lg:size-36"
          />
        </div>
        <ol className="flex w-full flex-row justify-around gap-2 px-2 lg:flex-col lg:items-center lg:gap-6 lg:px-10">
          {STEPS.map((step, index) => {
            const done = view.approved || index < furthestIndex;
            const current = step.key === shown;
            return (
              <li
                key={step.key}
                aria-current={current ? "step" : undefined}
                className="flex flex-col items-center gap-2 text-center"
              >
                <TickCircle
                  variant={current || done ? "Bold" : "Linear"}
                  aria-hidden="true"
                  className={cn(
                    "size-6 lg:size-[27px]",
                    current ? "text-brand" : done ? "text-black" : "text-black/40",
                  )}
                  color="currentColor"
                />
                <span
                  className={cn(
                    "text-sm font-medium lg:text-xl lg:leading-6",
                    current ? "text-brand" : "text-black/43",
                  )}
                >
                  {step.label}
                  <span className="sr-only">
                    {current ? " (current step)" : done ? " (completed)" : " (not started)"}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>
        <p className="hidden max-w-[379px] text-center text-md leading-[19px] text-text lg:block">
          {STEPS[shownIndex]?.hint}
        </p>
      </aside>

      {/* Figma right card: Previous / Skip step bar over the step's own card. */}
      <section
        aria-labelledby="kyc-step-title"
        className="flex min-w-0 flex-1 flex-col gap-4 rounded-card border border-card-border-soft bg-kyc-step-panel p-2"
      >
        <div className="flex items-center justify-between px-3 pt-3 text-md sm:px-5">
          {previous ? (
            <button
              type="button"
              onClick={() => setShown(previous.key)}
              className="inline-flex items-center gap-1.5 leading-[19px] text-landing-ink hover:underline"
            >
              <ArrowLeft2 size={18} aria-hidden="true" />
              Previous
            </button>
          ) : (
            <span aria-hidden="true" className="inline-flex items-center gap-1.5 text-black/40">
              <ArrowLeft2 size={18} />
              Previous
            </span>
          )}
          {next ? (
            <button
              type="button"
              onClick={() => setShown(next.key)}
              className="inline-flex items-center gap-1.5 text-text-link hover:underline"
            >
              Next step
              <ArrowRight2 size={18} aria-hidden="true" />
            </button>
          ) : (
            // Skipping leaves KYC unfinished; the dashboard prompts the user to resume (PRD FR-02).
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-text-link hover:underline"
            >
              Skip step
              <ArrowRight2 size={18} aria-hidden="true" />
            </Link>
          )}
        </div>

        {/* Figma KYC labels carry no asterisk; fields still set `required`/`aria-required`. */}
        <div className="flex flex-1 flex-col rounded-[20px] border border-card-border-soft bg-surface-raised px-5 py-8 sm:px-10 lg:min-h-[690px] lg:p-[70px] [&_label>span[aria-hidden=true]]:hidden [&_p[id$=-description]]:text-text-muted">
          {shown === "profile" && <ProfileStep view={view} countries={countries} />}
          {shown === "identity" && <IdentityStep view={view} countries={countries} />}
          {shown === "liveness" && <LivenessStep view={view} />}
        </div>
      </section>

      <IdentityApprovedDialog open={view.approved} method={view.identityMethod} />
    </div>
  );
}

/** Figma step header: 28/34 medium title, 18/25 muted subtitle. */
export function StepHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 id="kyc-step-title" className="text-[28px] leading-[34px] font-medium text-text">
        {title}
      </h2>
      <p className="text-lg leading-[25px] text-text-muted">{description}</p>
    </div>
  );
}
