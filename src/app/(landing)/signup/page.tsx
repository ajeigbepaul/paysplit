import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthDialog } from "@/features/auth/components/auth-dialog";
import { AuthDialogFallback } from "@/features/auth/components/auth-dialog-fallback";
import { SignupFlow } from "@/features/auth/components/signup-flow";

export const metadata: Metadata = { title: "Create an account" };

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[] }>;
}) {
  return (
    <Suspense
      fallback={
        <AuthDialogFallback
          title="Create an account"
          description="Enter your email to create account"
        />
      }
    >
      <SignupDialog searchParams={searchParams} />
    </Suspense>
  );
}

async function SignupDialog({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[] }>;
}) {
  const params = await searchParams;
  const initialEmail = Array.isArray(params.email) ? (params.email[0] ?? "") : (params.email ?? "");

  return (
    // No fixed title: each signup step renders its own Figma header (details → email code).
    <AuthDialog>
      <SignupFlow initialEmail={initialEmail} />
    </AuthDialog>
  );
}
