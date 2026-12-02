"use client";

import Link from "next/link";
import { useId, type ReactNode } from "react";

import type { CapabilityState } from "@/features/eligibility/eligibility";

export type GatedRenderProps = {
  /** Spread onto the gated control (button, link, switch). */
  disabled: boolean;
  "aria-describedby"?: string;
};

export interface GatedActionProps {
  /** From `getEligibility().capabilities[...]`, passed down from a Server Component. */
  state: CapabilityState;
  children: (props: GatedRenderProps) => ReactNode;
  /** Hide the inline explanation (e.g. inside a dense table row); the reason is still announced. */
  compact?: boolean;
}

/**
 * Renders a control that is disabled with an explanation when a capability is blocked
 * (PRD FR-06: "the interface explains the restriction and the required next step").
 * The API still enforces every rule (API-FINDINGS A11).
 */
export function GatedAction({ state, children, compact = false }: GatedActionProps) {
  const reasonId = useId();
  if (state.allowed) return <>{children({ disabled: false })}</>;

  return (
    <div className="flex flex-col items-start gap-1">
      {children({ disabled: true, "aria-describedby": reasonId })}
      <p id={reasonId} className={compact ? "sr-only" : "text-sm text-text-muted"}>
        {state.reason}{" "}
        {state.nextStep ? (
          <Link
            // Cast until the KYC/settings routes exist (typed routes); the hrefs are fixed literals.
            href={state.nextStep.href as never}
            className="font-medium text-text-link underline-offset-4 hover:underline"
          >
            {state.nextStep.label}
          </Link>
        ) : null}
      </p>
    </div>
  );
}
