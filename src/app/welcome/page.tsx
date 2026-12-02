import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight2, ProfileCircle, Setting2 } from "iconsax-reactjs";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Welcome" };

export default function WelcomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col justify-center px-5 py-12 sm:px-8">
      <p className="text-sm font-semibold tracking-wide text-brand-strong">PaySplit</p>
      <h1 className="text-3xl sm:text-4xl mt-3 font-semibold tracking-tight text-text">
        Welcome to PaySplit
      </h1>
      <p className="mt-3 max-w-2xl text-text-muted">
        Your account is ready. Choose what you&apos;d like to do next; you can return to either step
        from your dashboard.
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Card className="flex flex-col gap-5">
          <span className="flex size-11 items-center justify-center rounded-full bg-primary-50 text-brand-strong">
            <ProfileCircle size={24} aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-semibold text-text">Verify your identity</h2>
            <p className="mt-1 text-sm leading-6 text-text-muted">
              Complete your profile and identity check before moving money.
            </p>
          </div>
          <Button
            asChild
            variant="outline"
            className="mt-auto"
            trailingIcon={<ArrowRight2 size={18} aria-hidden="true" />}
          >
            <Link href="/onboarding/kyc">Continue to verification</Link>
          </Button>
        </Card>
        <Card className="flex flex-col gap-5">
          <span className="flex size-11 items-center justify-center rounded-full bg-primary-50 text-brand-strong">
            <Setting2 size={24} aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-semibold text-text">Set up your salary plan</h2>
            <p className="mt-1 text-sm leading-6 text-text-muted">
              Add your income, destinations and the rules that split each payday.
            </p>
          </div>
          <Button
            asChild
            className="mt-auto"
            trailingIcon={<ArrowRight2 size={18} aria-hidden="true" />}
          >
            <Link href="/dashboard">Go to dashboard</Link>
          </Button>
        </Card>
      </div>
    </main>
  );
}
