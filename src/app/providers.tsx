"use client";

import { useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { QueryClientProvider } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/query/get-query-client";

/** Devtools load only in development and never ship in the production bundle. */
const ReactQueryDevtools =
  process.env.NODE_ENV === "development"
    ? dynamic(() => import("@tanstack/react-query-devtools").then((m) => m.ReactQueryDevtools))
    : () => null;

/**
 * Client-side providers. The root layout wraps the app in this (wired by the lead,
 * outside Phase 2). One QueryClient per server render, one singleton in the browser.
 */
export function Providers({ children }: { children: ReactNode }) {
  // useState keeps the client stable if React suspends during the first render.
  const [queryClient] = useState(getQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />
    </QueryClientProvider>
  );
}
