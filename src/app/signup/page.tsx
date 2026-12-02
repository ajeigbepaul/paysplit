import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthDialog } from "@/features/auth/components/auth-dialog";
import { AuthDialogFallback } from "@/features/auth/components/auth-dialog-fallback";
import { LandingScene } from "@/features/auth/components/landing-scene";
import { SignupFlow } from "@/features/auth/components/signup-flow";

export const metadata: Metadata = { title: "Create an account" };

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[] }>;
}) {
  return (
    <LandingScene>
      <Suspense
        fallback={
          <AuthDialogFallback
            title="Create your PaySplit account"
            description="Set up your details to start building your salary plan."
          />
        }
      >
        <SignupDialog searchParams={searchParams} />
      </Suspense>
    </LandingScene>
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
    <AuthDialog
      title="Create your PaySplit account"
      description="Set up your details to start building your salary plan."
    >
      <SignupFlow initialEmail={initialEmail} />
    </AuthDialog>
  );
}
