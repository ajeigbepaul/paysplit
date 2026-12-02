import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthDialog } from "@/features/auth/components/auth-dialog";
import { AuthDialogFallback } from "@/features/auth/components/auth-dialog-fallback";
import { LandingScene } from "@/features/auth/components/landing-scene";
import { LoginForm } from "@/features/auth/components/login-form";
import { safeNextPath } from "@/lib/auth-routes";

export const metadata: Metadata = { title: "Log in" };

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default function LoginPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return (
    <LandingScene>
      <Suspense
        fallback={
          <AuthDialogFallback
            title="Welcome back!"
            description="Log in to your PaySplit account."
          />
        }
      >
        <LoginDialog searchParams={searchParams} />
      </Suspense>
    </LandingScene>
  );
}

async function LoginDialog({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const nextPath = safeNextPath(first(params.next));
  const reason = first(params.reason);
  const resetComplete = first(params.reset) === "success";

  return (
    <AuthDialog title="Welcome back!" description="Log in to your PaySplit account.">
      <LoginForm nextPath={nextPath} reason={reason} resetComplete={resetComplete} />
    </AuthDialog>
  );
}
