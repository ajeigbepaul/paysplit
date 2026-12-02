import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthDialog } from "@/features/auth/components/auth-dialog";
import { AuthDialogFallback } from "@/features/auth/components/auth-dialog-fallback";
import { LandingScene } from "@/features/auth/components/landing-scene";
import { SignupFallbackFlow } from "@/features/auth/components/signup-fallback-flow";
import { getSetupToken } from "@/lib/session";

export const metadata: Metadata = { title: "Verify your email" };

export default function VerifySignupPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[]; reason?: string | string[] }>;
}) {
  return (
    <LandingScene>
      <Suspense
        fallback={
          <AuthDialogFallback
            title="Check your email"
            description="Enter the code we sent to finish creating your account."
          />
        }
      >
        <VerifySignupDialog searchParams={searchParams} />
      </Suspense>
    </LandingScene>
  );
}

async function VerifySignupDialog({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[]; reason?: string | string[] }>;
}) {
  const params = await searchParams;
  const email = Array.isArray(params.email) ? (params.email[0] ?? "") : (params.email ?? "");
  const reason = Array.isArray(params.reason) ? params.reason[0] : params.reason;
  const hasSetupToken = Boolean(await getSetupToken());

  return (
    <AuthDialog
      title={hasSetupToken ? "Create your password" : "Check your email"}
      description={
        hasSetupToken
          ? "Your email is verified. Set a password to finish."
          : "Enter the code we sent to finish creating your account."
      }
    >
      <SignupFallbackFlow email={email} hasSetupToken={hasSetupToken} reason={reason} />
    </AuthDialog>
  );
}
