"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { SetupChecklistDialog } from "./setup-checklist-dialog";
import type { SetupData } from "./types";

const DISMISSED = "ps_setup_dismissed";

type SetupChecklistContext = { openSetup: () => void; available: boolean };

const Context = createContext<SetupChecklistContext>({ openSetup: () => {}, available: false });

/** Opens the setup checklist from anywhere on the dashboard (banner, onboarding card). */
export function useSetupChecklist() {
  return useContext(Context);
}

function readDismissed() {
  try {
    return window.sessionStorage.getItem(DISMISSED) === "1";
  } catch {
    return false;
  }
}

/**
 * Holds the "Configure your Salary Partitions" modal for the dashboard. While setup is
 * incomplete it opens on arrival, once per browser session: closing it means "later",
 * and the onboarding banner reopens it.
 */
export function SetupChecklistProvider({
  data,
  children,
}: {
  data: SetupData | null;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const shouldOpen = data !== null && !data.checklist.completed;

  // Decided after hydration: sessionStorage only exists in the browser.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- opens once on arrival
    if (shouldOpen && !readDismissed()) setOpen(true);
  }, [shouldOpen]);

  const onOpenChange = useCallback((next: boolean) => {
    setOpen(next);
    if (!next) {
      try {
        window.sessionStorage.setItem(DISMISSED, "1");
      } catch {
        // Private mode: the modal may open again next visit, which is fine.
      }
    }
  }, []);

  const value = useMemo(
    () => ({ openSetup: () => setOpen(true), available: data !== null }),
    [data],
  );

  return (
    <Context value={value}>
      {children}
      {data && <SetupChecklistDialog data={data} open={open} onOpenChange={onOpenChange} />}
    </Context>
  );
}
