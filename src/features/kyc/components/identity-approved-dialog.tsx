"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import welcomeBadge from "@/assets/welcome/welcome-badge.webp";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

const PROOF: Record<string, string> = {
  bvn: "Your BVN and liveness check have been authenticated by the provider.",
  nin: "Your NIN and liveness check have been authenticated by the provider.",
};

/**
 * Figma "Identity Approved" (455 wide): the same light-ray badge as the welcome modal,
 * then "Continue to Setup Checklist". The setup checklist opens from the dashboard.
 */
export function IdentityApprovedDialog({ open, method }: { open: boolean; method: string | null }) {
  const router = useRouter();
  return (
    <Dialog open={open} onOpenChange={(next) => !next && router.push("/dashboard")}>
      <DialogContent
        hideClose
        overlayClassName="bg-overlay-landing backdrop-blur-md"
        className="gap-0 overflow-hidden p-0 sm:max-w-[415px] sm:rounded-modal"
      >
        <div className="relative">
          <Image
            src={welcomeBadge}
            alt=""
            aria-hidden="true"
            sizes="803px"
            className="pointer-events-none absolute top-[2.5px] left-1/2 h-auto w-[803px] max-w-none -translate-x-1/2 select-none"
          />
          {/* Figma: 24 px padding + a 226 px badge area, then 20 px to the text. */}
          <div aria-hidden="true" className="h-[270px]" />
          <div className="relative flex flex-col items-center gap-2 px-6 pb-6 text-center">
            <DialogTitle className="text-2xl leading-[1.1] font-normal tracking-[-0.04em] text-text-modal-title">
              Identity Approved
            </DialogTitle>
            <DialogDescription className="max-w-[330px] text-md leading-[1.5] text-text-auth-footer">
              {(method && PROOF[method]) ??
                "Your ID document and liveness check have been authenticated by the provider."}
            </DialogDescription>
          </div>
        </div>
        <div className="border-t border-border p-6">
          <Button asChild fullWidth className="h-15! rounded-lg">
            <Link href="/dashboard">Continue to Setup Checklist</Link>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
