import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthDialog } from "@/features/auth/components/auth-dialog";
import { AuthDialogFallback } from "@/features/auth/components/auth-dialog-fallback";
import { ForgotPasswordFlow } from "@/features/auth/components/forgot-password-flow";
import { LandingScene } from "@/features/auth/components/landing-scene";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[] }>;
}) {
  return (
    <LandingScene>
      <Suspense
        fallback={
          <AuthDialogFallback
            title="Reset your password"
            description="We’ll help you get back into PaySplit."
          />
        }
      >
        <ForgotPasswordDialog searchParams={searchParams} />
      </Suspense>
    </LandingScene>
  );
}

async function ForgotPasswordDialog({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[] }>;
}) {
  const params = await searchParams;
  const initialEmail = Array.isArray(params.email) ? (params.email[0] ?? "") : (params.email ?? "");

  return (
    <AuthDialog title="Reset your password" description="We’ll help you get back into PaySplit.">
      <ForgotPasswordFlow initialEmail={initialEmail} />
    </AuthDialog>
  );
}
