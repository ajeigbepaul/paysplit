import { ArrowRight, EmptyWallet, Wallet } from "iconsax-reactjs";
import type { Metadata } from "next";

import { AllocationBar, type AccentColor } from "@/components/ui/allocation-bar";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Panel,
  StatValue,
} from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar, ProgressRing } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { StatusPill, statusConfig, type Status } from "@/components/ui/status-pill";
import { Stepper } from "@/components/ui/stepper";
import { contrastRatio } from "@/styles/contrast";
import {
  accents,
  contrastPairs,
  ramps,
  statusPairs,
  walletAccents,
  walletColors,
  type Swatch,
} from "@/styles/palette";

import { ChoiceDemos } from "./_components/choice-demos";
import { DataDemos } from "./_components/data-demos";
import { FormDemos } from "./_components/form-demos";
import { OverlayDemos } from "./_components/overlay-demos";

export const metadata: Metadata = {
  title: "Design system",
  description: "PaySplit tokens and UI primitives, with every state.",
  robots: { index: false, follow: false },
};

const sections = [
  ["colours", "Colours"],
  ["typography", "Typography"],
  ["spacing", "Spacing, radii, shadows"],
  ["buttons", "Buttons"],
  ["forms", "Form controls"],
  ["choices", "Choice controls"],
  ["overlays", "Overlays"],
  ["feedback", "Feedback"],
  ["progress", "Progress and steps"],
  ["cards", "Cards and identity"],
  ["data", "Data"],
] as const;

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-6">
      <div className="mb-5 flex flex-col gap-1">
        <h2 id={`${id}-heading`} className="text-2xl font-semibold text-text">
          {title}
        </h2>
        {description && <p className="max-w-3xl text-sm text-text-muted">{description}</p>}
      </div>
      <Card className="flex flex-col gap-6">{children}</Card>
    </section>
  );
}

function SubHeading({ children }: { children: React.ReactNode }) {
  return <h3 className="text-md font-semibold text-text">{children}</h3>;
}

function SwatchRow({ swatches }: { swatches: readonly Swatch[] }) {
  return (
    <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6 lg:grid-cols-11">
      {swatches.map(([token, hex]) => (
        <li key={token} className="flex flex-col gap-1.5">
          <span
            aria-hidden="true"
            className="h-12 rounded-lg border border-border"
            style={{ background: `var(--color-${token})` }}
          />
          <span className="text-xs font-medium text-text">{token}</span>
          <span className="text-xs text-text-muted uppercase tabular-nums">{hex}</span>
        </li>
      ))}
    </ul>
  );
}

const ratio = (fg: string, bg: string) => `${contrastRatio(fg, bg).toFixed(2)}:1`;

const typeScale = [
  ["text-display", "Display 50 / bold / tight", "₦850,000.00", "text-display tabular-nums"],
  ["text-h1", "H1 48/58 bold", "Split Rules", "text-h1"],
  ["text-stat", "Stat value 32/40 semibold", "₦612,500", "text-stat tabular-nums"],
  ["text-2xl", "24/32 semibold", "Configure your Salary Partitions", "text-2xl font-semibold"],
  ["text-xl", "Modal title 20/30 semibold", "Create New Wallet", "text-xl font-semibold"],
  ["text-md", "Text md 16/24", "Salary Account Balance", "text-md"],
  ["text-sm", "Text sm 14/20", "Table cells, labels, modal subtitles", "text-sm"],
  [
    "text-table",
    "Table header 13/19 medium",
    "TRANSACTION REFERENCE",
    "text-table text-text-table-header",
  ],
  ["text-xs", "Text xs 12/18", "Status pills, captions", "text-xs"],
] as const;

const radii = [
  ["rounded-input", "8 · inputs"],
  ["rounded-lg", "12 · buttons, menus"],
  ["rounded-xl", "16 · list cards"],
  ["rounded-card", "24 · cards, modals"],
  ["rounded-panel", "32 · dashboard panel"],
  ["rounded-full", "full · pills"],
] as const;

const shadows = [
  ["shadow-xs", "xs · inputs"],
  ["shadow-card", "card"],
  ["shadow-popover", "popover"],
  ["shadow-modal", "modal"],
] as const;

const spacing = [2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 52, 56, 80, 100];

const allStatuses = Object.keys(statusConfig) as Status[];

const kycSteps = [
  { id: "profile", title: "Profile Basics", description: "Country and phone number" },
  { id: "identity", title: "Identity Verification", description: "BVN, NIN or international ID" },
  { id: "liveness", title: "Biometrics Liveness", description: "A quick selfie check" },
];

const setupSteps = [
  { id: "income", title: "Salary income source" },
  { id: "wallet", title: "Create first wallet" },
  { id: "beneficiary", title: "Add beneficiary" },
  { id: "rule", title: "Create first split rule" },
];

const allocation: { id: string; label: string; percent: number; color: AccentColor }[] = [
  { id: "rent", label: "Rent", percent: 35, color: "blue" },
  { id: "savings", label: "Savings", percent: 20, color: "green" },
  { id: "trip", label: "Dec Trip Fund", percent: 15, color: "orange" },
  { id: "mum", label: "Mum (GTBank)", percent: 10, color: "purple" },
];

export default function DesignSystemPage() {
  return (
    <main id="main" className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-3">
        <Badge variant="brand" className="self-start">
          Internal · not indexed
        </Badge>
        <h1 className="text-2xl font-bold text-text sm:text-h1">Design system</h1>
        <p className="max-w-3xl text-md text-text-muted">
          Figma tokens and accessible primitives for PaySplit (ADR-0007, ADR-0013). Every component
          is shown in its states so reviewers, Playwright and axe can check them in one place.
        </p>
        <nav aria-label="Sections">
          <ul className="flex flex-wrap gap-2">
            {sections.map(([id, label]) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="inline-flex min-h-8 items-center rounded-full border border-border bg-surface-raised px-3 text-sm text-text hover:border-border-strong"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <Section
        id="colours"
        title="Colours"
        description="Figma ramps. Text never uses Primary 500, Gray 500/600 or the raw accents; it uses the AA shades below (FIGMA-GAPS G-14)."
      >
        <SubHeading>Primary</SubHeading>
        <SwatchRow swatches={ramps.primary} />
        <SubHeading>Gray (neutral)</SubHeading>
        <SwatchRow swatches={ramps.gray} />
        <SubHeading>Ink (cool grey for forms and secondary text)</SubHeading>
        <SwatchRow swatches={ramps.ink} />
        <SubHeading>Accents</SubHeading>
        <SwatchRow swatches={accents} />

        <SubHeading>Status (text on tint)</SubHeading>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {statusPairs.map(({ name, bg, text }) => (
            <li
              key={name}
              className="flex flex-col gap-1 rounded-xl p-4"
              style={{ background: bg[1], color: text[1] }}
            >
              <span className="text-sm font-semibold">{name}</span>
              <span className="text-xs tabular-nums">
                {text[0]} {text[1].toUpperCase()} on {bg[1].toUpperCase()}
              </span>
              <span className="text-xs font-medium tabular-nums">{ratio(text[1], bg[1])}</span>
            </li>
          ))}
        </ul>

        <SubHeading>Wallet accents (API enum)</SubHeading>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {walletColors.map((name) => {
            const c = walletAccents[name];
            return (
              <li key={name} className="flex flex-col items-start gap-1.5">
                <span
                  aria-hidden="true"
                  className="flex size-12 items-center justify-center rounded-full"
                  style={{ background: c.bg, color: c.fg }}
                >
                  <Wallet size={24} variant="Bulk" />
                </span>
                <span className="text-xs font-medium text-text capitalize">{name}</span>
                <span className="text-xs text-text-muted tabular-nums">
                  icon {ratio(c.fg, c.bg)}
                </span>
              </li>
            );
          })}
        </ul>

        <SubHeading>Key contrast pairings</SubHeading>
        <ul className="grid gap-2 text-sm sm:grid-cols-2">
          {contrastPairs.map(({ label, fg, bg }) => (
            <li key={label} className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-8 w-12 shrink-0 items-center justify-center rounded-md border border-border text-xs font-semibold"
                style={{ background: bg, color: fg }}
              >
                Aa
              </span>
              <span className="flex-1 text-text">{label}</span>
              <span className="font-medium text-text tabular-nums">{ratio(fg, bg)}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="typography"
        title="Typography"
        description="Inter by default; Arimo, DM Sans, Manrope, Plus Jakarta Sans, Switzer, Public Sans and Poppins only where Figma uses them (FIGMA-GAPS I-10). Amounts use tabular figures."
      >
        <ul className="flex flex-col divide-y divide-border">
          {typeScale.map(([token, spec, sample, classes]) => (
            <li
              key={token}
              className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:gap-6"
            >
              <span className="w-56 shrink-0 text-xs text-text-muted">
                <code className="font-medium text-text">{token}</code> · {spec}
              </span>
              <span className={`${classes} break-words text-text`}>{sample}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="spacing"
        title="Spacing, radii, shadows"
        description="Figma 'Numbers' scale on Tailwind's 4 px step (2/6/10 are the half steps)."
      >
        <SubHeading>Spacing (px)</SubHeading>
        <ul className="flex flex-wrap items-end gap-4">
          {spacing.map((px) => (
            <li key={px} className="flex flex-col items-center gap-1">
              <span
                aria-hidden="true"
                className="block bg-brand"
                style={{ width: px, height: 12 }}
              />
              <span className="text-xs text-text-muted tabular-nums">{px}</span>
            </li>
          ))}
        </ul>
        <SubHeading>Radii</SubHeading>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-6">
          {radii.map(([cls, label]) => (
            <li key={cls} className="flex flex-col gap-1.5">
              <span
                aria-hidden="true"
                className={`h-16 border-2 border-primary-300 bg-primary-50 ${cls}`}
              />
              <span className="text-xs text-text-muted">{label}</span>
            </li>
          ))}
        </ul>
        <SubHeading>Shadows</SubHeading>
        <ul className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          {shadows.map(([cls, label]) => (
            <li key={cls} className="flex flex-col gap-2">
              <span aria-hidden="true" className={`h-16 rounded-xl bg-surface-raised ${cls}`} />
              <span className="text-xs text-text-muted">{label}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="buttons"
        title="Buttons"
        description="Figma button set: Primary 500 fill with a white label (2.63:1, an owner-approved deviation below AA), borderless Outline and Text link in Primary 500, Inactive on Primary 50 (FIGMA-GAPS G-14)."
      >
        <div className="flex flex-wrap items-center gap-3">
          <Button trailingIcon={<ArrowRight size={18} aria-hidden="true" />}>
            Continue to KYC
          </Button>
          <Button variant="outline">Go to Dashboard</Button>
          <Button variant="ghost">Skip step</Button>
          <Button variant="link">Forgot password</Button>
          <Button variant="destructive">Delete wallet</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm">Small primary</Button>
          <Button size="sm" variant="outline">
            Small outline
          </Button>
          <Button size="sm" variant="ghost">
            Small ghost
          </Button>
          <Button size="icon" variant="outline" aria-label="Add wallet">
            <EmptyWallet size={20} aria-hidden="true" />
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button loading>Saving</Button>
          <Button variant="outline" loading>
            Verifying
          </Button>
          <Button disabled>Inactive</Button>
          <Button variant="outline" disabled>
            Inactive outline
          </Button>
          <Button asChild variant="outline">
            <a href="#buttons">Link styled as a button</a>
          </Button>
        </div>
        <div className="sm:max-w-sm">
          <Button fullWidth size="lg">
            Full width (modals on phones)
          </Button>
        </div>
      </Section>

      <Section
        id="forms"
        title="Form controls"
        description="Each control is wired by FormField: label, description and error are linked with aria-describedby; errors set aria-invalid."
      >
        <FormDemos />
      </Section>

      <Section id="choices" title="Choice controls">
        <ChoiceDemos />
      </Section>

      <Section
        id="overlays"
        title="Overlays"
        description="Radix primitives: focus is trapped and restored, Esc closes. Dialogs become full-height bottom sheets below 640 px."
      >
        <OverlayDemos />
      </Section>

      <Section id="feedback" title="Feedback" description="Status is always an icon plus text.">
        <SubHeading>Status pills</SubHeading>
        <ul className="flex flex-wrap gap-2">
          {allStatuses.map((s) => (
            <li key={s}>
              <StatusPill status={s} />
            </li>
          ))}
        </ul>
        <SubHeading>Badges</SubHeading>
        <div className="flex flex-wrap items-center gap-2">
          <Badge>Tier 1</Badge>
          <Badge variant="brand">Expected</Badge>
          <Badge variant="success">Verified</Badge>
          <Badge variant="warning">Awaiting salary</Badge>
          <Badge variant="error">Overdue</Badge>
          <Badge variant="outline">Bills</Badge>
          <Badge variant="count" size="sm">
            3<span className="sr-only"> unread notifications</span>
          </Badge>
        </div>
        <SubHeading>Alerts</SubHeading>
        <div className="grid gap-3">
          <Alert
            variant="info"
            title="Complete onboarding"
            action={<Button size="sm">Continue</Button>}
          >
            Finish KYC to get your salary account number.
          </Alert>
          <Alert variant="warning" title="Salary still awaited">
            Your next split is expected on Nov 25, 2026. It runs once the salary arrives.
          </Alert>
          <Alert variant="error" title="Name mismatch">
            The name on your BVN doesn&apos;t match your profile. Check your details and try again.
          </Alert>
          <Alert variant="success" title="Identity approved">
            Your salary account is being created.
          </Alert>
        </div>
        <SubHeading>Loading</SubHeading>
        <div className="flex flex-wrap items-center gap-6">
          <Spinner label="Loading" />
          <Spinner size={28} className="text-brand-strong" label="Loading balance" />
          <div className="flex w-64 flex-col gap-2" aria-hidden="true">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-3 w-full" />
          </div>
        </div>
        <SubHeading>Empty state</SubHeading>
        <div className="rounded-xl border border-dashed border-border-input">
          <EmptyState
            icon={<EmptyWallet size={32} variant="Bulk" />}
            title="No wallets yet"
            body="Create a wallet to set money aside for savings, bills or a goal."
            action={<Button>Create wallet</Button>}
          />
        </div>
      </Section>

      <Section id="progress" title="Progress and steps">
        <div className="grid gap-8 md:grid-cols-[16rem_1fr]">
          <Stepper label="KYC progress" steps={kycSteps} currentIndex={1} />
          <div className="flex flex-col gap-8">
            <Stepper
              label="Setup checklist progress"
              orientation="horizontal"
              steps={setupSteps}
              currentIndex={2}
            />
            <div className="flex items-center gap-4">
              <ProgressRing value={60} label="Account setup" />
              <div>
                <p className="text-md font-medium text-text">Complete your account setup</p>
                <p className="text-sm text-text-muted">3 of 5 steps done</p>
              </div>
            </div>
            <ProgressBar
              value={30}
              label="Dec Trip Fund goal"
              valueText="₦120,000 of ₦400,000 (30%)"
              showLabel
            />
            <ProgressBar value={100} label="Emergency fund goal" tone="success" showLabel />
          </div>
        </div>
        <AllocationBar label="Split allocation" segments={allocation} />
        <AllocationBar
          label="Split allocation (over-allocated)"
          segments={[...allocation, { id: "car", label: "Car loan", percent: 30, color: "red" }]}
        />
      </Section>

      <Section id="cards" title="Cards and identity">
        <Panel className="bg-surface">
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="mb-2">
                <CardTitle as="h3">Salary Account Balance</CardTitle>
                <Badge variant="brand">Expected</Badge>
              </CardHeader>
              <StatValue>₦612,500.00</StatValue>
              <CardDescription>Next split run: Nov 25, 2026</CardDescription>
            </Card>
            <Card>
              <CardHeader className="mb-2">
                <CardTitle as="h3">Account details</CardTitle>
              </CardHeader>
              <CardContent className="gap-1">
                <CardDescription>Providus Bank</CardDescription>
                <div className="flex items-center gap-1">
                  <span className="text-lg font-semibold tabular-nums">9912345678</span>
                  <CopyButton value="9912345678" label="Copy account number" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="mb-2">
                <CardTitle as="h3">Profile</CardTitle>
              </CardHeader>
              <div className="flex items-center gap-3">
                <Avatar name="Olivia Rhye" size="lg" decorative />
                <div>
                  <p className="font-medium text-text">Olivia Rhye</p>
                  <p className="text-sm text-text-muted">Member since 2026</p>
                </div>
              </div>
            </Card>
          </div>
        </Panel>
        <div className="flex flex-wrap items-center gap-3">
          <Avatar name="Olivia Rhye" size="sm" />
          <Avatar name="Adebayo Ogunlesi" size="md" />
          <Avatar name="Chiamaka" size="lg" />
          <Avatar name="Tolu Ade" size="xl" />
          <CopyButton value="PS-24A91" label="Copy reference" showLabel />
        </div>
      </Section>

      <Section
        id="data"
        title="Data"
        description="A semantic table from 768 px; a card list below it. The first cell is the row action, so the whole row is clickable and keyboard reachable."
      >
        <DataDemos />
      </Section>
    </main>
  );
}
