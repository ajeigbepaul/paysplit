import Link from "next/link";
import { ArrowRight2, CardReceive, Chart2, Wallet2 } from "iconsax-reactjs";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function LandingScene({ children }: { children?: React.ReactNode }) {
  return (
    <main className="relative min-h-screen overflow-hidden bg-surface">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-48 -right-36 size-[32rem] rounded-full bg-primary-100/70 blur-3xl"
      />
      <div className="relative mx-auto flex min-h-screen w-full max-w-7xl flex-col px-5 sm:px-8">
        <header className="flex h-20 items-center justify-between">
          <Link href="/" className="text-xl font-bold tracking-tight text-brand-strong">
            PaySplit
          </Link>
          <nav aria-label="Account" className="flex items-center gap-3">
            <Button asChild variant="link" size="sm">
              <Link href="/login">Log in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/signup">Create account</Link>
            </Button>
          </nav>
        </header>

        <section className="grid flex-1 items-center gap-12 py-12 lg:grid-cols-[1fr_0.9fr] lg:py-20">
          <div className="max-w-2xl">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-primary-50 px-3 py-1.5 text-sm font-medium text-brand-strong">
              <span className="size-2 rounded-full bg-success-text" aria-hidden="true" />A clearer
              way to manage payday
            </p>
            <h1 className="text-4xl sm:text-6xl max-w-xl leading-tight font-semibold tracking-tight text-text">
              Your salary, split around what matters.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-8 text-text-muted">
              Set your priorities once. PaySplit helps direct each salary into savings wallets and
              the people you pay, with every transfer easy to follow.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" trailingIcon={<ArrowRight2 size={18} aria-hidden="true" />}>
                <Link href="/signup">Get started</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/login">Log in</Link>
              </Button>
            </div>
            <p className="mt-4 text-sm text-text-subtle">
              Free to set up. You stay in control of your split rules.
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-lg">
            <div
              aria-hidden="true"
              className="absolute -inset-5 rounded-[2rem] bg-gradient-to-br from-primary-100 to-transparent"
            />
            <Card className="relative rounded-panel p-5 shadow-card sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-text-muted">Your next payday</p>
                  <p className="mt-1 text-2xl font-semibold text-text">Ready when you are</p>
                </div>
                <span className="rounded-full bg-success-bg px-3 py-1 text-sm font-medium text-success-text">
                  Rules set
                </span>
              </div>
              <div className="rounded-2xl mt-7 bg-brand-strong p-5 text-white">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-full bg-white/15">
                    <CardReceive size={22} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm text-white/75">Salary account</p>
                    <p className="font-medium">One deposit. Your plan takes over.</p>
                  </div>
                </div>
                <div className="my-5 ml-5 h-7 border-l border-dashed border-white/40" />
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white/10 p-4">
                    <Wallet2 size={20} aria-hidden="true" />
                    <p className="mt-3 text-sm text-white/75">Savings wallets</p>
                    <p className="font-semibold">Goals, funded</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-4">
                    <Chart2 size={20} aria-hidden="true" />
                    <p className="mt-3 text-sm text-white/75">Split rules</p>
                    <p className="font-semibold">Your priorities</p>
                  </div>
                </div>
              </div>
              <p className="mt-5 text-sm leading-6 text-text-muted">
                Track what was received, what was allocated, and where each transfer went.
              </p>
            </Card>
          </div>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-5 text-sm text-text-subtle">
          <span>PaySplit · Salary management made clearer</span>
          <span>Secure by design. Your account stays yours.</span>
        </footer>
      </div>
      {children}
    </main>
  );
}
