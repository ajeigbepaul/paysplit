import Link from "next/link";

import { Button } from "@/components/ui/button";
import { SignOutControl } from "@/features/auth/components/sign-out-control";

export default function DashboardPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col justify-center px-5 py-12 sm:px-8">
      <p className="text-sm font-semibold tracking-wide text-brand-strong">PaySplit</p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-text sm:text-h1">
        Your dashboard
      </h1>
      <p className="mt-3 max-w-xl text-text-muted">
        Your account is ready. The dashboard and salary-plan setup are coming next.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button asChild variant="outline">
          <Link href="/onboarding/kyc">Continue to identity verification</Link>
        </Button>
        <SignOutControl />
      </div>
    </main>
  );
}
