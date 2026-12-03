"use client";

import { useState } from "react";
import { Add } from "iconsax-reactjs";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toaster";
import type { Category } from "@/features/categories/schemas";
import { endpoints } from "@/lib/api/endpoints";
import { bffDownload } from "@/lib/query/browser-fetch";

import { CreateWalletDialog } from "./create-wallet-dialog";

/**
 * Figma hero buttons: "Export" downloads the statement CSV (`GET /transactions/export`,
 * every transaction), "Create Wallet" opens the wallet form used in the setup checklist.
 */
export function HeroActions({ categories }: { categories: Category[] }) {
  const [exporting, setExporting] = useState(false);

  const exportStatement = async () => {
    setExporting(true);
    try {
      const { blob, filename } = await bffDownload(endpoints.transactions.export());
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("We couldn’t export your statement. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex gap-3">
      <Button
        type="button"
        variant="outline"
        loading={exporting}
        onClick={() => void exportStatement()}
        trailingIcon={<ExportIcon />}
        className="glass-edge h-15! gap-2 rounded-lg border-0 px-5 text-sm leading-[17px] font-normal text-white hover:bg-black/40"
      >
        Export
      </Button>
      <CreateWalletDialog
        categories={categories}
        trigger={
          <Button
            type="button"
            leadingIcon={<Add size={16} aria-hidden="true" />}
            className="h-15! gap-2 rounded-lg px-5 text-sm leading-[1.3] font-normal shadow-[0_0_1px_rgb(0_0_0/0.25)]"
          >
            Create Wallet
          </Button>
        }
      />
    </div>
  );
}

/** Figma "vuesax/linear/export" (16 px), drawn from the design's own paths. */
function ExportIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="1203 346 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M1213.96 351.933C1216.36 352.14 1217.34 353.373 1217.34 356.073V356.16C1217.34 359.14 1216.15 360.333 1213.17 360.333H1208.83C1205.85 360.333 1204.65 359.14 1204.65 356.16V356.073C1204.65 353.393 1205.62 352.16 1207.98 351.94" />
      <path d="M1211 356V348.413" />
      <path d="M1213.23 349.9L1211 347.667L1208.77 349.9" />
    </svg>
  );
}
