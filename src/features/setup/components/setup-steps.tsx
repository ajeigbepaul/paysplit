"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { People, TickCircle, WalletMoney } from "iconsax-reactjs";

import { Alert } from "@/components/ui/alert";
import { AmountInput, formatNairaInput } from "@/components/ui/amount-input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Combobox } from "@/components/ui/combobox";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioCardGroup } from "@/components/ui/radio-card-group";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import {
  createBeneficiaryAction,
  createSplitRuleAction,
  createWalletAction,
  resolveAccountAction,
  saveIncomeAction,
} from "@/features/setup/actions";
import { updateSplitRuleAction } from "@/features/split-rules/actions";
import { SUGGESTED_PRIORITIES, type SplitRule } from "@/features/split-rules/schemas";
import { updateWalletAction } from "@/features/wallets/actions";
import { ACCENT_COLORS, type AccentColor, type Wallet } from "@/features/wallets/schemas";
import type { ActionResult } from "@/lib/api/action";
import { formatKobo, type Kobo } from "@/lib/money";
import { cn } from "@/lib/utils/cn";

import type { SetupData } from "./types";

type Result = ActionResult<unknown> | null;

/** Figma setup inputs: 60 px tall, radius 12. */
const FIELD = "h-15! rounded-lg";

function fieldError(result: Result, name: string) {
  return result && !result.ok ? result.error.fieldErrors?.[name]?.[0] : undefined;
}

/** The form-level message, unless it only repeats a field error shown inline. */
function FormError({ result }: { result: Result }) {
  if (!result || result.ok) return null;
  const inline = Object.values(result.error.fieldErrors ?? {}).flat();
  if (inline.includes(result.error.message)) return null;
  return (
    <Alert variant="error" live>
      {result.error.message}
    </Alert>
  );
}

function StepBody({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-5 px-6 pt-7 pb-8">
      {title && <h3 className="text-lg leading-7 font-medium text-text">{title}</h3>}
      {children}
    </div>
  );
}

function StepFooter({ children }: { children: React.ReactNode }) {
  return <div className="flex gap-3 border-t border-border p-6">{children}</div>;
}

/** Figma "Skip" / "Go Back": white, 1 px #D0D5DD, dark label. */
function SecondaryButton(props: React.ComponentProps<typeof Button>) {
  return (
    <Button
      type="button"
      variant="outline"
      {...props}
      className="h-15! min-w-0 flex-1 rounded-lg border border-border-input bg-white text-md font-normal text-neutral-text hover:bg-ink-50"
    />
  );
}

function PrimaryButton(props: React.ComponentProps<typeof Button>) {
  return <Button type="submit" {...props} className="h-15! min-w-0 flex-1 rounded-lg text-md" />;
}

function ordinal(day: number) {
  const tens = day % 100;
  if (tens >= 11 && tens <= 13) return `${day}th`;
  return `${day}${{ 1: "st", 2: "nd", 3: "rd" }[day % 10] ?? "th"}`;
}

const PAYDAYS = Array.from({ length: 31 }, (_, i) => ({
  value: String(i + 1),
  label: i === 30 ? "31st (last day)" : ordinal(i + 1),
}));

/** Kobo → "₦850,000" for prefilling. */
function nairaText(kobo: number) {
  return formatKobo(kobo as Kobo, { decimals: "auto" });
}

// ---------------------------------------------------------------------------
// Step 1: Salary Income Source
// ---------------------------------------------------------------------------

export function IncomeStep({ data, onNext }: { data: SetupData; onNext: () => void }) {
  const [employerName, setEmployer] = useState(data.income?.employerName ?? "");
  const [amount, setAmount] = useState(data.income ? nairaText(data.income.monthlyAmount) : "");
  const [payday, setPayday] = useState(data.income ? String(data.income.paydayDay) : "");
  const [result, setResult] = useState<Result>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          const res = await saveIncomeAction({
            employerName,
            monthlyAmount: amount,
            paydayDay: payday,
          });
          setResult(res);
          if (res.ok) onNext();
        });
      }}
    >
      <StepBody title="Salary Income Source">
        <FormError result={result} />
        <FormField label="Employer" error={fieldError(result, "employerName")}>
          <Input
            value={employerName}
            onChange={(e) => setEmployer(e.currentTarget.value)}
            placeholder="e.g Talent Nation"
            maxLength={120}
            autoComplete="organization"
            className={FIELD}
          />
        </FormField>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="Monthly Salary Amount" error={fieldError(result, "monthlyAmount")}>
            <AmountInput
              symbol="inline"
              value={amount}
              onValueChange={setAmount}
              placeholder="e.g ₦850,000"
              className={FIELD}
            />
          </FormField>
          <FormField label="Expected Payday Day of Month" error={fieldError(result, "paydayDay")}>
            <Select
              value={payday}
              onValueChange={setPayday}
              options={PAYDAYS}
              placeholder="Select a day"
              className={FIELD}
            />
          </FormField>
        </div>
      </StepBody>
      <StepFooter>
        <SecondaryButton onClick={onNext} disabled={pending}>
          Skip
        </SecondaryButton>
        <PrimaryButton loading={pending}>Next</PrimaryButton>
      </StepFooter>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Step 2: Create First Wallet
// ---------------------------------------------------------------------------

const ACCENT_LABEL = (color: string) => color.charAt(0).toUpperCase() + color.slice(1);

export function WalletStep({
  categories,
  done,
  onBack,
  onNext,
  title = "Create First Wallet",
  backLabel = "Go Back",
  submitLabel = "Next",
  initial,
  secondarySubmits = false,
}: {
  categories: SetupData["categories"];
  /** The user already has a wallet: an empty form may simply continue. */
  done: boolean;
  onBack: () => void;
  /** `intent` is "save" for the secondary submit (Figma "Save"), else "next". */
  onNext: (walletId?: string, intent?: "save" | "next") => void;
  title?: string;
  backLabel?: string;
  submitLabel?: string;
  /** Edit mode: prefill from this wallet and `PATCH` it instead of creating one. */
  initial?: Wallet;
  /** The secondary button also saves (Figma "Save" / "Create Rule") instead of going back. */
  secondarySubmits?: boolean;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [categoryId, setCategoryId] = useState(
    initial?.category?.id ?? initial?.categoryId ?? categories[0]?.id ?? "",
  );
  const [target, setTarget] = useState(
    initial?.targetAmount ? nairaText(initial.targetAmount) : "",
  );
  const [noTarget, setNoTarget] = useState(Boolean(initial && !initial.targetAmount));
  const [accentColor, setAccent] = useState<AccentColor>(
    (ACCENT_COLORS as readonly string[]).includes(initial?.accentColor ?? "")
      ? (initial?.accentColor as AccentColor)
      : "green",
  );
  const [result, setResult] = useState<Result>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const intent =
          (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "save"
            ? "save"
            : "next";
        // Already have a wallet and left the form empty: just move on.
        if (done && !name.trim()) return onNext(undefined, intent);
        startTransition(async () => {
          const fields = { name, categoryId, accentColor, targetAmount: target, noTarget };
          const res = initial
            ? await updateWalletAction({ id: initial.id, ...fields })
            : await createWalletAction(fields);
          setResult(res);
          if (res.ok) onNext(res.data.id, intent);
        });
      }}
    >
      <StepBody title={title}>
        {done && (
          <p className="-mt-2 text-sm text-text-table-header">
            You already have a wallet. Add another, or select Next to continue.
          </p>
        )}
        <FormError result={result} />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="Wallet Name" required error={fieldError(result, "name")}>
            <Input
              value={name}
              onChange={(e) => setName(e.currentTarget.value)}
              placeholder="e.g Children school fees"
              maxLength={60}
              autoComplete="off"
              className={FIELD}
            />
          </FormField>
          <FormField label="Select Category" error={fieldError(result, "categoryId")}>
            <Select
              value={categoryId}
              onValueChange={setCategoryId}
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
              placeholder="Select a category"
              className={FIELD}
            />
          </FormField>
          <div className="flex flex-col gap-3">
            <FormField label="Budget Target Amount (₦)" error={fieldError(result, "targetAmount")}>
              <AmountInput
                symbol="inline"
                value={noTarget ? "" : target}
                onValueChange={setTarget}
                placeholder="e.g ₦1,500,000"
                disabled={noTarget}
                className={FIELD}
              />
            </FormField>
            <div className="flex items-center gap-3">
              <Checkbox
                id="setup-no-target"
                checked={noTarget}
                onCheckedChange={(checked) => setNoTarget(checked === true)}
                className="size-4"
              />
              <Label htmlFor="setup-no-target" className="text-sm font-medium text-neutral-text">
                No Targeted Amount
              </Label>
            </div>
          </div>
          <FormField label="Accent Color" error={fieldError(result, "accentColor")}>
            <Select
              value={accentColor}
              onValueChange={(value) => setAccent(value as AccentColor)}
              options={ACCENT_COLORS.map((color) => ({
                value: color,
                label: (
                  <span className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="size-[30px] shrink-0 rounded-full"
                      style={{ backgroundColor: `var(--color-wallet-${color})` }}
                    />
                    {ACCENT_LABEL(color)}
                  </span>
                ),
              }))}
              className={cn(FIELD, "pl-3")}
            />
          </FormField>
        </div>
      </StepBody>
      <StepFooter>
        {secondarySubmits ? (
          <SecondaryButton type="submit" value="save" disabled={pending}>
            {backLabel}
          </SecondaryButton>
        ) : (
          <SecondaryButton onClick={onBack} disabled={pending}>
            {backLabel}
          </SecondaryButton>
        )}
        <PrimaryButton loading={pending}>{submitLabel}</PrimaryButton>
      </StepFooter>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Step 3: Create First Recipient/Beneficiary
// ---------------------------------------------------------------------------

type Lookup =
  | { state: "idle" }
  | { state: "loading" }
  | { state: "found"; name: string }
  | { state: "failed"; message: string };

export function BeneficiaryStep({
  data,
  onBack,
  onNext,
  title = "Create First Recipient/Beneficiary",
  backLabel = "Go Back",
  submitLabel = "Create Split Rule",
  secondarySubmits = false,
}: {
  data: Pick<SetupData, "categories" | "banks" | "checklist">;
  onBack: () => void;
  /** `intent` is "save" for the secondary submit (Figma "Save"), else "next". */
  onNext: (beneficiaryId?: string, intent?: "save" | "next") => void;
  title?: string;
  backLabel?: string;
  submitLabel?: string;
  /** The secondary button also saves (Figma "Save" / "Create Rule"). */
  secondarySubmits?: boolean;
}) {
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [categoryId, setCategoryId] = useState(data.categories[0]?.id ?? "");
  const [narration, setNarration] = useState("");
  const [lookup, setLookup] = useState<Lookup>({ state: "idle" });
  const [result, setResult] = useState<Result>(null);
  const [pending, startTransition] = useTransition();
  const done = data.checklist.beneficiary;
  const latest = useRef(0);

  // Look the account name up as soon as the 10th digit is in (API: "call when the 10th
  // digit is entered"). Only the latest lookup may update the label.
  useEffect(() => {
    if (!bankCode || accountNumber.length !== 10) return;
    const ticket = ++latest.current;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- shows the lookup is running
    setLookup({ state: "loading" });
    void resolveAccountAction({ bankCode, accountNumber }).then((res) => {
      if (ticket !== latest.current) return;
      setLookup(
        res.ok
          ? { state: "found", name: res.data.accountName }
          : { state: "failed", message: res.error.message },
      );
    });
  }, [bankCode, accountNumber]);

  const accountChanged = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 10);
    setAccountNumber(digits);
    if (digits.length !== 10) {
      latest.current++;
      setLookup({ state: "idle" });
    }
  };

  const accountMessage =
    lookup.state === "failed" ? lookup.message : fieldError(result, "accountNumber");

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const intent =
          (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "save"
            ? "save"
            : "next";
        if (done && !accountNumber) return onNext(undefined, intent);
        startTransition(async () => {
          const res = await createBeneficiaryAction({
            bankCode,
            accountNumber,
            categoryId,
            narration: narration.trim() || undefined,
          });
          setResult(res);
          if (res.ok) onNext(res.data.id, intent);
        });
      }}
    >
      <StepBody title={title}>
        {done && (
          <p className="-mt-2 text-sm text-text-table-header">
            You already have a beneficiary. Add another, or continue to your split rule.
          </p>
        )}
        <FormError result={result} />
        {data.banks === null && (
          <Alert variant="warning">
            We can’t load the bank list right now. Please try again in a few minutes.
          </Alert>
        )}
        <div className="flex flex-col gap-5 rounded-[20px] border border-card-border-soft p-5">
          <FormField label="Bank Name" required error={fieldError(result, "bankCode")}>
            <Combobox
              options={(data.banks ?? []).map((bank) => ({
                value: bank.code,
                label: bank.name,
                keywords: bank.code,
              }))}
              value={bankCode || null}
              onValueChange={setBankCode}
              placeholder="e.g Access bank"
              emptyMessage="No bank matches that name"
              disabled={data.banks === null}
              className={FIELD}
            />
          </FormField>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <FormField label="Account  Number (10 Digits)" error={accountMessage}>
                <Input
                  value={accountNumber}
                  onChange={(e) => accountChanged(e.currentTarget.value)}
                  inputMode="numeric"
                  placeholder="e.g 1234567898"
                  autoComplete="off"
                  maxLength={10}
                  className={FIELD}
                />
              </FormField>
              <p aria-live="polite" className="min-h-6 text-md">
                {lookup.state === "loading" && (
                  <span className="text-sm text-text-table-header">Checking account name…</span>
                )}
                {lookup.state === "found" && (
                  <span className="flex items-center gap-2 text-account-resolved">
                    {lookup.name}
                    <TickCircle size={20} variant="Bold" aria-label="verified" />
                  </span>
                )}
              </p>
            </div>
            <FormField label="Select Category" error={fieldError(result, "categoryId")}>
              <Select
                value={categoryId}
                onValueChange={setCategoryId}
                options={data.categories.map((c) => ({ value: c.id, label: c.name }))}
                placeholder="Select a category"
                className={FIELD}
              />
            </FormField>
          </div>
          <FormField
            label="Payment Narration / Reference Note (optional)"
            error={fieldError(result, "narration")}
          >
            <Input
              value={narration}
              onChange={(e) => setNarration(e.currentTarget.value)}
              placeholder="e.g., payment for rent"
              maxLength={100}
              autoComplete="off"
              className={FIELD}
            />
          </FormField>
        </div>
      </StepBody>
      <StepFooter>
        {secondarySubmits ? (
          <SecondaryButton type="submit" value="save" disabled={pending}>
            {backLabel}
          </SecondaryButton>
        ) : (
          <SecondaryButton onClick={onBack} disabled={pending}>
            {backLabel}
          </SecondaryButton>
        )}
        <PrimaryButton loading={pending} disabled={lookup.state === "loading"}>
          {submitLabel}
        </PrimaryButton>
      </StepFooter>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Step 4: Create First Split Rule
// ---------------------------------------------------------------------------

export function RuleStep({
  data,
  created,
  onDone,
  title = "Create First Split Rule",
  submitLabel = "Complete Setup & Launch Dashboard",
  initial,
}: {
  data: Pick<SetupData, "wallets" | "beneficiaries" | "checklist">;
  created: { walletId?: string; beneficiaryId?: string };
  title?: string;
  submitLabel?: string;
  /** Edit (reconfigure) this rule instead of creating one. */
  initial?: SplitRule;
  onDone: () => void;
}) {
  const initialDestination = initial
    ? {
        walletId:
          initial.walletId ??
          (initial.destinationType === "wallet" ? initial.destination?.id : undefined),
        beneficiaryId:
          initial.beneficiaryId ??
          (initial.destinationType === "beneficiary" ? initial.destination?.id : undefined),
      }
    : created;
  const [name, setName] = useState(initial?.name ?? "");
  const [priority, setPriority] = useState(String(initial?.priority ?? 10));
  const [destinationType, setDestinationType] = useState<"wallet" | "beneficiary">(
    initialDestination.beneficiaryId
      ? "beneficiary"
      : initialDestination.walletId || data.wallets.length > 0 || data.beneficiaries.length === 0
        ? "wallet"
        : "beneficiary",
  );
  const [walletId, setWalletId] = useState(
    initialDestination.walletId ?? data.wallets[0]?.id ?? "",
  );
  const [beneficiaryId, setBeneficiaryId] = useState(
    initialDestination.beneficiaryId ?? data.beneficiaries[0]?.id ?? "",
  );
  const [method, setMethod] = useState<"fixed" | "percentage">(
    initial?.method === "percentage" ? "percentage" : "fixed",
  );
  const [value, setValue] = useState(
    initial
      ? initial.method === "percentage"
        ? String(initial.value)
        : formatNairaInput(String(initial.value / 100), { symbol: true })
      : "",
  );
  const [result, setResult] = useState<Result>(null);
  const [pending, startTransition] = useTransition();
  const done = !initial && data.checklist.splitRule;

  const wallet = destinationType === "wallet";
  const destinations = wallet
    ? data.wallets.map((w) => ({
        value: w.id,
        label: `${w.name} (current bal: ${formatKobo((w.balance ?? 0) as Kobo)})`,
      }))
    : data.beneficiaries.map((b) => ({
        value: b.id,
        label: [b.accountName, b.bankName].filter(Boolean).join(" · ") || b.accountNumber || b.id,
      }));

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (done && !name.trim()) return onDone();
        startTransition(async () => {
          const fields = {
            name,
            priority,
            destinationType,
            ...(wallet ? { walletId } : { beneficiaryId }),
            method,
            value,
          };
          const res = initial
            ? await updateSplitRuleAction({ id: initial.id, ...fields })
            : await createSplitRuleAction(fields);
          setResult(res);
          if (res.ok) onDone();
        });
      }}
    >
      <StepBody title={title}>
        {done && (
          <p className="-mt-2 text-sm text-text-table-header">
            You already have a split rule. Add another, or finish to open your dashboard.
          </p>
        )}
        <FormError result={result} />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="Rule Name" required error={fieldError(result, "name")}>
            <Input
              value={name}
              onChange={(e) => setName(e.currentTarget.value)}
              placeholder="e.g Payment for gbese"
              maxLength={80}
              autoComplete="off"
              className={FIELD}
            />
          </FormField>
          <FormField label="Priority" error={fieldError(result, "priority")}>
            <Select
              value={priority}
              onValueChange={setPriority}
              options={SUGGESTED_PRIORITIES.map((p) => ({ value: String(p), label: String(p) }))}
              className={FIELD}
            />
          </FormField>
        </div>

        <FormField
          label="Destination Type"
          required
          group
          error={fieldError(result, "destinationType")}
        >
          <RadioCardGroup
            value={destinationType}
            onValueChange={(next) => setDestinationType(next as "wallet" | "beneficiary")}
            options={[
              {
                value: "wallet",
                title: "Move to Wallet",
                description: "Internal budget, savings account",
                icon: <DestinationIcon Icon={WalletMoney} />,
              },
              {
                value: "beneficiary",
                title: "Send to Beneficiary",
                description: "External bank payout",
                icon: <DestinationIcon Icon={People} />,
              },
            ]}
            className="font-dm [&_[id$=-desc]]:truncate"
          />
        </FormField>

        <FormField
          label={wallet ? "Select Wallet" : "Select Beneficiary"}
          required
          error={fieldError(result, wallet ? "walletId" : "beneficiaryId")}
        >
          <Select
            value={wallet ? walletId : beneficiaryId}
            onValueChange={wallet ? setWalletId : setBeneficiaryId}
            options={destinations}
            placeholder={wallet ? "Create a wallet first" : "Add a beneficiary first"}
            disabled={destinations.length === 0}
            className={FIELD}
          />
        </FormField>

        <div className="flex flex-col gap-3">
          <FormField label="Allocation Method & Value" required group>
            <SegmentedControl
              value={method}
              onValueChange={(next) => {
                setMethod(next as "fixed" | "percentage");
                setValue("");
              }}
              options={[
                { value: "fixed", label: "Fix Amount (₦)" },
                { value: "percentage", label: "Percentage (%)" },
              ]}
              className="self-start"
            />
          </FormField>
          <FormField
            label={method === "fixed" ? "Amount" : "Percentage"}
            hideLabel
            error={fieldError(result, "value")}
          >
            {method === "fixed" ? (
              <AmountInput
                symbol="inline"
                value={value}
                onValueChange={setValue}
                placeholder="e.g ₦30,000"
                className={FIELD}
              />
            ) : (
              <Input
                value={value}
                onChange={(e) => setValue(e.currentTarget.value)}
                inputMode="decimal"
                placeholder="e.g 20%"
                autoComplete="off"
                className={FIELD}
              />
            )}
          </FormField>
        </div>
      </StepBody>
      <StepFooter>
        <PrimaryButton loading={pending}>{submitLabel}</PrimaryButton>
      </StepFooter>
    </form>
  );
}

function DestinationIcon({ Icon }: { Icon: typeof People }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-chip-bg text-black">
      <Icon size={22} variant="Bold" aria-hidden="true" />
    </span>
  );
}
