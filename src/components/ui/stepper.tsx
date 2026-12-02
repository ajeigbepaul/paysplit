import { TickCircle } from "iconsax-reactjs";

import { cn } from "@/lib/utils/cn";

export type StepState = "complete" | "current" | "upcoming";

export interface StepperStep {
  id: string;
  title: React.ReactNode;
  description?: React.ReactNode;
}

export interface StepperProps {
  steps: StepperStep[];
  /** Index of the current step. Steps before it are complete. */
  currentIndex: number;
  /**
   * `vertical`: KYC sidebar (Profile Basics → Identity Verification → Biometrics Liveness).
   * `horizontal`: 4-step setup wizard header.
   */
  orientation?: "vertical" | "horizontal";
  /** Accessible name of the list, e.g. "KYC progress". */
  label: string;
  className?: string;
}

const stateText: Record<StepState, string> = {
  complete: "completed",
  current: "current step",
  upcoming: "not started",
};

function stateFor(index: number, currentIndex: number): StepState {
  if (index < currentIndex) return "complete";
  if (index === currentIndex) return "current";
  return "upcoming";
}

function Marker({ state, number }: { state: StepState; number: number }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-semibold tabular-nums",
        state === "complete" && "border-brand-strong bg-brand-strong text-white",
        state === "current" && "border-brand-strong bg-white text-brand-strong",
        state === "upcoming" && "border-ink-300 bg-white text-text-muted",
      )}
    >
      {state === "complete" ? <TickCircle size={18} variant="Bold" /> : number}
    </span>
  );
}

/**
 * Progress through a multi-step flow. An ordered list; the current step has
 * `aria-current="step"` and each step's state is also given as text.
 */
export function Stepper({
  steps,
  currentIndex,
  orientation = "vertical",
  label,
  className,
}: StepperProps) {
  const vertical = orientation === "vertical";
  return (
    <ol
      aria-label={label}
      className={cn(vertical ? "flex flex-col" : "flex w-full items-start", className)}
    >
      {steps.map((step, index) => {
        const state = stateFor(index, currentIndex);
        const isLast = index === steps.length - 1;
        return (
          <li
            key={step.id}
            aria-current={state === "current" ? "step" : undefined}
            data-state={state}
            className={cn(
              "relative",
              vertical
                ? "flex gap-3 pb-8 last:pb-0"
                : "flex flex-1 flex-col items-center gap-2 text-center",
            )}
          >
            {/* Connector line to the next step. */}
            {!isLast && (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute",
                  vertical
                    ? "top-8 bottom-0 left-4 w-0.5 -translate-x-1/2"
                    : "top-4 left-1/2 h-0.5 w-full",
                  index < currentIndex ? "bg-brand-strong" : "bg-ink-200",
                )}
              />
            )}
            <Marker state={state} number={index + 1} />
            <span className={cn("flex flex-col gap-0.5", vertical ? "pt-1" : "px-1")}>
              <span
                className={cn(
                  "text-sm font-medium",
                  state === "upcoming" ? "text-text-muted" : "text-text",
                  state === "current" && "font-semibold",
                  !vertical && "sr-only sm:not-sr-only",
                )}
              >
                {step.title}
              </span>
              <span className="sr-only">, {stateText[state]}</span>
              {step.description && vertical && (
                <span className="text-xs text-text-muted">{step.description}</span>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
