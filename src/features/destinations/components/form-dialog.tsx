"use client";

import Image from "next/image";
import { CloseCircle } from "iconsax-reactjs";

import headerArt from "@/assets/setup/modal-header.svg";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils/cn";

/**
 * Figma "Create New Wallet" / "Add Recipient/Beneficiary" shell: 678 wide, centred, the
 * grey header art, a centred 32 px title and a close ×. The body is a setup form.
 * With `description` it takes the Figma "Create Split Rule" header instead: DM Sans
 * 24/28 title over a 14/20 #475467 subtitle.
 */
export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        overlayClassName="bg-overlay-landing backdrop-blur-md"
        className="gap-0 overflow-x-hidden p-0 sm:max-w-[678px] sm:rounded-modal [&_span.text-error-text[aria-hidden=true]]:text-inherit"
      >
        <div className="relative px-6 pt-10 pb-2 text-center">
          <Image
            src={headerArt}
            alt=""
            aria-hidden="true"
            unoptimized
            className="pointer-events-none absolute inset-x-0 top-0 h-[120px] w-full object-cover select-none"
          />
          <DialogTitle
            className={cn(
              "relative font-semibold text-[#101828]",
              description
                ? "font-dm text-2xl leading-7"
                : "text-[32px] leading-10 tracking-[-0.01em]",
            )}
          >
            {title}
          </DialogTitle>
          {description && (
            <DialogDescription className="relative mt-1 font-dm text-sm leading-5 text-[#475467]">
              {description}
            </DialogDescription>
          )}
          <DialogClose
            aria-label="Close"
            className="absolute top-8 right-6 inline-flex size-11 cursor-pointer items-center justify-center rounded-lg text-ink-500 hover:bg-ink-100"
          >
            <CloseCircle size={26} aria-hidden="true" />
          </DialogClose>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  );
}
