"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

import { SetupChecklistDialog } from "./setup-checklist-dialog";
import type { SetupData } from "./types";

/**
 * Opens the setup checklist on arrival until setup is complete; closing it (Esc,
 * outside click, or finishing) leaves a button to reopen it.
 */
export function SetupChecklistLauncher({ data }: { data: SetupData }) {
  const [open, setOpen] = useState(!data.checklist.completed);
  if (data.checklist.completed && !open) return null;
  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        Continue setup checklist
      </Button>
      <SetupChecklistDialog data={data} open={open} onOpenChange={setOpen} />
    </>
  );
}
