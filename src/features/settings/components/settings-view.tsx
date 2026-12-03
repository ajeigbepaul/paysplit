"use client";

import { useRef, useState, useTransition } from "react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { ArrowRight, ArrowRight2, Copy, TickCircle } from "iconsax-reactjs";

import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { AmountInput, formatNairaInput } from "@/components/ui/amount-input";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { defaultDialCodes, PhoneInput } from "@/components/ui/phone-input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toaster";
import { WalletIconTile, walletAccent } from "@/features/destinations/components/wallet-card";
import { nationalDigits } from "@/features/kyc/components/profile-step";
import { saveIncomeAction } from "@/features/setup/actions";
import { walletKeys } from "@/features/wallets/keys";
import { walletListSchema, type Wallet } from "@/features/wallets/schemas";
import type { ActionResult } from "@/lib/api/action";
import { endpoints } from "@/lib/api/endpoints";
import { formatKobo, type Kobo } from "@/lib/money";
import { bffFetch } from "@/lib/query/browser-fetch";
import { cn } from "@/lib/utils/cn";

import {
  removeProfileImageAction,
  setNotificationPreferenceAction,
  updateProfileAction,
  uploadProfileImageAction,
} from "../actions";
import { settingsKeys } from "../keys";
import {
  NOTIFICATION_EVENTS,
  PROFILE_IMAGE_MAX_BYTES,
  profileSchema,
  type NotificationChannel,
  type NotificationEvent,
  type Profile,
} from "../schemas";
import { ChangePasswordDialog } from "./change-password-dialog";
import { compressImage, ordinal } from "../view";

type Result = ActionResult<unknown> | null;
const FIELD = "h-15! rounded-[12px]";

function fieldError(result: Result, name: string) {
  return result && !result.ok ? result.error.fieldErrors?.[name]?.[0] : undefined;
}

/** Re-reads the profile (and the header avatar / name) after a change. */
function useProfileRefresh() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return () => {
    void queryClient.invalidateQueries({ queryKey: settingsKeys.all });
    router.refresh();
  };
}

/**
 * Figma "Profile & Setting": a 420 px column (profile card, Account Details, Wallets,
 * Here to help) beside Personal details, Salary Income Source, Notifications and
 * Security. Data from `GET /users/me/profile`.
 */
export function SettingsView({ supportUrl }: { supportUrl?: string }) {
  const { data, isPending, isError } = useQuery({
    queryKey: settingsKeys.profile(),
    queryFn: ({ signal }) => bffFetch(endpoints.users.profile(), { schema: profileSchema, signal }),
  });

  return (
    <>
      <PageHeader
        title="Profile & Setting"
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Profile & Setting" }]}
        className="px-5 py-5 sm:px-9"
      />
      <div className="mx-3 mb-6 rounded-[32px] border border-card-border-soft bg-white px-3 pt-3 pb-4 sm:mx-5 sm:px-4 sm:pt-4 sm:pb-5">
        {isPending ? (
          <div className="grid gap-4 lg:grid-cols-[420px_minmax(0,1fr)]" aria-busy="true">
            <Skeleton className="h-[720px] rounded-[24px]" />
            <Skeleton className="h-[720px] rounded-[24px]" />
          </div>
        ) : isError || !data ? (
          <p className="py-16 text-center text-sm text-text-muted">
            We couldn’t load your profile. Please refresh to try again.
          </p>
        ) : (
          <div className="grid items-start gap-4 lg:grid-cols-[420px_minmax(0,1fr)]">
            <div className="flex flex-col gap-2.5">
              <ProfileCard profile={data} />
              <div className="flex flex-col gap-4 rounded-[24px] border border-card-border-soft bg-tab-track p-2">
                <SectionTitle className="px-5 pt-3">Account Details</SectionTitle>
                <AccountCard profile={data} />
                <SectionTitle className="px-5 py-1.5">Wallets</SectionTitle>
                <WalletRows />
                <SectionTitle className="px-5 py-1.5">Here to help</SectionTitle>
                <HelpCard supportUrl={supportUrl} />
              </div>
            </div>

            <div className="flex flex-col gap-2.5 rounded-[24px] border border-card-border-soft bg-tab-track p-2">
              <PersonalDetails key={`p-${data.user?.updatedAt ?? ""}`} profile={data} />
              <IncomeSource key={`i-${data.income?.updatedAt ?? ""}`} profile={data} />
              <Notifications profile={data} />
              <Security profile={data} />
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function SectionTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h2 className={cn("text-lg leading-[22px] text-text", className)}>{children}</h2>;
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={`Copy ${label}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          toast.success(`${label} copied`);
          window.setTimeout(() => setCopied(false), 2000);
        } catch {
          toast.error("Couldn't copy. Select it and copy it manually.");
        }
      }}
      className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-black hover:bg-ink-100"
    >
      {copied ? (
        <TickCircle size={22} variant="Bold" aria-hidden="true" />
      ) : (
        <Copy size={22} variant="Bold" aria-hidden="true" />
      )}
    </button>
  );
}

/**
 * Figma profile card: 80 px photo, name (Arimo 28), tier, then Account ID (copy) and
 * Member since, and "Change profile photo" (1.5 px #33A7F5 outline, 60 tall).
 */
function ProfileCard({ profile }: { profile: Profile }) {
  const user = profile.user;
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Your profile";
  const memberSince = profile.memberSince ?? user?.createdAt;
  const tier = profile.tier;
  const photo = typeof user?.profileImageUrl === "string" ? user.profileImageUrl : null;
  const input = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const refresh = useProfileRefresh();

  const upload = (file: File) =>
    startTransition(async () => {
      let image = file;
      try {
        image = await compressImage(file);
      } catch {
        // Upload the original if the browser can't decode it; the API validates it.
      }
      if (image.size > PROFILE_IMAGE_MAX_BYTES) {
        toast.error("Choose a photo under 4 MB.");
        return;
      }
      const formData = new FormData();
      formData.set("image", image);
      const res = await uploadProfileImageAction(formData);
      if (!res.ok) return void toast.error(res.error.message);
      toast.success("Profile photo updated");
      refresh();
    });

  return (
    <section
      aria-label="Profile"
      className="flex flex-col gap-5 rounded-[20px] bg-[linear-gradient(180deg,#eaf6ff_0%,rgb(234_246_255/0)_100%)] p-5"
    >
      <div className="flex items-center gap-[18px]">
        <Avatar name={name} src={photo} decorative className="size-20 text-2xl" />
        <div className="flex min-w-0 flex-col gap-px">
          <p className="truncate font-arimo text-[28px] leading-[1.45] text-black">{name}</p>
          {tier !== null && tier !== undefined && tier !== "" && (
            <p className="text-sm leading-[1.45] text-text-tertiary">Tier {tier}</p>
          )}
        </div>
      </div>
      <div aria-hidden="true" className="h-px bg-[rgb(51_167_245/0.1)]" />
      <dl className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-sm leading-[1.45] text-text-tertiary">Account ID:</dt>
          <dd className="flex items-center gap-[7px] text-md leading-[1.45] text-black">
            {profile.accountId ?? "—"}
            {profile.accountId && <CopyButton value={profile.accountId} label="Account ID" />}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-sm leading-[1.45] text-text-tertiary">Member since:</dt>
          <dd className="text-md leading-[1.45] text-black">
            {memberSince ? format(parseISO(memberSince), "MMMM yyyy") : "—"}
          </dd>
        </div>
      </dl>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) upload(file);
        }}
      />
      <div className="flex flex-col items-center gap-2">
        <Button
          type="button"
          variant="outline"
          loading={pending}
          onClick={() => input.current?.click()}
          className="h-15! w-full rounded-[12px] border-[1.5px] border-text-link bg-transparent text-md leading-4 font-medium text-text-link hover:bg-white/60"
        >
          Change profile photo
        </Button>
        {photo && (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const res = await removeProfileImageAction({});
                if (!res.ok) return void toast.error(res.error.message);
                toast.success("Profile photo removed");
                refresh();
              })
            }
            className="cursor-pointer text-sm text-text-tertiary hover:underline disabled:opacity-50"
          >
            Remove photo
          </button>
        )}
      </div>
    </section>
  );
}

/** Figma account card (as on beneficiary detail): number 40 px with copy, name, bank. */
function AccountCard({ profile }: { profile: Profile }) {
  const account = profile.salaryAccount;
  const primary = account?.accounts?.[0];
  const number =
    account?.accountNumber ?? primary?.accountNumber ?? profile.accountDetails?.accountNumber;
  const accountName =
    account?.accountName ?? profile.accountDetails?.accountName ?? primary?.accountName;
  const bankName = account?.bankName ?? primary?.bankName ?? profile.accountDetails?.bankName;

  if (!number) {
    return (
      <div className="rounded-[20px] border border-card-border-soft bg-white p-3.5 text-sm text-text-table-header">
        Your dedicated salary account appears here once your identity is verified.{" "}
        <Link
          href={"/onboarding/kyc" as Route}
          className="font-medium text-text-link hover:underline"
        >
          Complete KYC
        </Link>
      </div>
    );
  }

  return (
    <dl className="flex flex-col gap-3 rounded-[20px] border border-card-border-soft bg-white p-3.5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <dt className="font-manrope text-sm leading-[1.45] text-text-tertiary">
            Account Number:
          </dt>
          <dd className="font-dm text-[40px] leading-[1.45] font-medium text-black tabular-nums">
            {number}
          </dd>
        </div>
        <CopyButton value={number} label="Account number" />
      </div>
      {accountName && (
        <div>
          <dt className="font-manrope text-sm leading-[1.45] text-text-tertiary">Account Name:</dt>
          <dd className="font-dm text-md leading-[1.45] font-medium text-black">{accountName}</dd>
        </div>
      )}
      {bankName && (
        <div>
          <dt className="font-manrope text-sm leading-[1.45] text-text-tertiary">Bank Name:</dt>
          <dd className="font-dm text-md leading-[1.45] font-medium text-black">{bankName}</dd>
        </div>
      )}
    </dl>
  );
}

/**
 * Figma wallet rows: stacked 22 px-radius cards washed with the wallet's accent, a 39 px
 * icon tile, name (14/500), category (12), balance (18) and a chevron to the wallet.
 */
function WalletRows() {
  const { data, isPending } = useQuery({
    queryKey: walletKeys.list(),
    queryFn: ({ signal }) =>
      bffFetch(endpoints.wallets.list(), { schema: walletListSchema, signal }),
  });

  if (isPending) return <Skeleton className="h-[214px] rounded-[22px]" />;
  if (!data?.length) {
    return (
      <p className="rounded-[20px] border border-card-border-soft bg-white p-3.5 text-sm text-text-table-header">
        No wallets yet.{" "}
        <Link
          href={"/destinations" as Route}
          className="font-medium text-text-link hover:underline"
        >
          Create one
        </Link>
      </p>
    );
  }

  return (
    <ul className="flex flex-col">
      {data.map((wallet) => (
        <WalletRow key={wallet.id} wallet={wallet} />
      ))}
    </ul>
  );
}

function WalletRow({ wallet }: { wallet: Wallet }) {
  const accent = walletAccent(wallet);
  return (
    <li
      style={{
        backgroundImage: `linear-gradient(180deg, color-mix(in srgb, ${accent} 10%, white) 0%, color-mix(in srgb, ${accent} 0%, transparent) 100%)`,
      }}
      className="relative -mb-11 rounded-[22px] px-4 pt-4 pb-[60px] last:mb-0 last:pb-4"
    >
      <Link
        href={`/destinations/wallets/${wallet.id}` as Route}
        className="flex items-center justify-between gap-4 after:absolute after:inset-0 after:rounded-[22px]"
      >
        <span className="flex min-w-0 items-center gap-[9px]">
          <WalletIconTile wallet={wallet} size={39} />
          <span className="flex min-w-0 flex-col gap-1">
            <span className="truncate text-sm leading-[17px] font-medium text-black">
              {wallet.name}
            </span>
            <span className="text-xs leading-[15px] text-text-table-header">
              {wallet.category?.name ?? "Wallet"}
            </span>
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5 text-lg leading-[22px] text-black tabular-nums">
          {formatKobo((wallet.balance ?? 0) as Kobo, { decimals: "auto" })}
          <ArrowRight2 size={20} aria-hidden="true" />
        </span>
      </Link>
    </li>
  );
}

function HelpCard({ supportUrl }: { supportUrl?: string }) {
  return (
    <div className="flex flex-col gap-5 rounded-[20px] border border-card-border-soft bg-white p-3.5">
      <p className="font-dm text-sm leading-[1.45] text-text-tertiary">
        Questions about your account? Our support team is available around the clock.
      </p>
      {supportUrl && (
        <a
          href={supportUrl}
          target={supportUrl.startsWith("https://") ? "_blank" : undefined}
          rel="noreferrer"
          className="inline-flex items-center gap-1 self-start text-sm leading-[1.45] font-medium text-text-link hover:underline"
        >
          Contact support
          <ArrowRight size={14} aria-hidden="true" />
        </a>
      )}
    </div>
  );
}

/** A right-column section: title row (16 px inset, 41 tall) and a white 20 px card. */
function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section aria-label={title} className="flex flex-col gap-2.5">
      <div className="flex min-h-[41px] items-center justify-between gap-3 px-4">
        <SectionTitle>{title}</SectionTitle>
        {action}
      </div>
      <div className="rounded-[20px] border border-card-border-soft bg-white p-3.5">{children}</div>
    </section>
  );
}

function SaveButton({ pending, form }: { pending: boolean; form: string }) {
  return (
    <Button
      type="submit"
      form={form}
      loading={pending}
      className="h-[37px]! rounded-[12px] px-3.5 text-sm leading-[1.3] font-normal"
    >
      Save changes
    </Button>
  );
}

/**
 * Figma "Personal details": first and last name (locked after KYC approval), email
 * (read-only) and phone. Saved with "Save changes", which appears once edited.
 */
function PersonalDetails({ profile }: { profile: Profile }) {
  const user = profile.user;
  const locked = profile.namesLocked ?? profile.kycStatus === "approved";
  const initialCountry = typeof user?.countryCode === "string" ? user.countryCode : "NG";
  const dial = defaultDialCodes.find((d) => d.country === initialCountry) ?? defaultDialCodes[0]!;
  const initialPhone = user?.phoneNumber ? nationalDigits(user.phoneNumber, dial.code) : "";
  const [firstName, setFirstName] = useState(user?.firstName ?? "");
  const [lastName, setLastName] = useState(user?.lastName ?? "");
  const [country, setCountry] = useState(initialCountry);
  const [phone, setPhone] = useState(initialPhone);
  const [result, setResult] = useState<Result>(null);
  const [pending, startTransition] = useTransition();
  const refresh = useProfileRefresh();
  const dirty =
    firstName !== (user?.firstName ?? "") ||
    lastName !== (user?.lastName ?? "") ||
    country !== initialCountry ||
    phone !== initialPhone;

  return (
    <Section
      title="Personal details"
      action={dirty ? <SaveButton pending={pending} form="personal-details" /> : null}
    >
      <form
        id="personal-details"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const code = defaultDialCodes.find((d) => d.country === country)?.code ?? dial.code;
          const digits = phone.replace(/\D/g, "").replace(/^0+/, "");
          startTransition(async () => {
            const res = await updateProfileAction({
              ...(locked ? {} : { firstName, lastName }),
              ...(digits ? { phoneNumber: `${code}${digits}` } : {}),
            });
            setResult(res);
            if (res.ok) {
              toast.success("Personal details saved");
              refresh();
            }
          });
        }}
        className="flex flex-col gap-2.5"
      >
        {result && !result.ok && !Object.keys(result.error.fieldErrors ?? {}).length && (
          <Alert variant="error" live>
            {result.error.message}
          </Alert>
        )}
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="First name" error={fieldError(result, "firstName")}>
            <Input
              value={firstName}
              onChange={(e) => setFirstName(e.currentTarget.value)}
              disabled={locked}
              autoComplete="given-name"
              className={FIELD}
            />
          </FormField>
          <FormField label="Last name" error={fieldError(result, "lastName")}>
            <Input
              value={lastName}
              onChange={(e) => setLastName(e.currentTarget.value)}
              disabled={locked}
              autoComplete="family-name"
              className={FIELD}
            />
          </FormField>
        </div>
        {locked && (
          <p className="-mt-1 text-sm leading-5 text-text-tertiary">
            Your name matches your verified ID, so it can’t be changed here.
          </p>
        )}
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="Email address">
            <Input value={user?.email ?? ""} readOnly disabled className={FIELD} />
          </FormField>
          <FormField label="Phone Number" error={fieldError(result, "phoneNumber")}>
            <PhoneInput
              country={country}
              onCountryChange={setCountry}
              value={phone}
              onChange={(e) => setPhone(e.currentTarget.value)}
              placeholder="803 456 7890"
              autoComplete="tel-national"
              className={FIELD}
            />
          </FormField>
        </div>
      </form>
    </Section>
  );
}

/**
 * Figma "Salary Income Source": employer, monthly salary (NGN) and the expected payday
 * (1st–31st). Saved with `PUT /setup/income`.
 */
function IncomeSource({ profile }: { profile: Profile }) {
  const income = profile.income;
  const initial = {
    employerName: income?.employerName ?? "",
    monthlyAmount: income?.monthlyAmount
      ? formatNairaInput(String(income.monthlyAmount / 100), { symbol: true })
      : "",
    paydayDay: income?.paydayDay ? String(income.paydayDay) : "",
  };
  const [employerName, setEmployerName] = useState(initial.employerName);
  const [monthlyAmount, setMonthlyAmount] = useState(initial.monthlyAmount);
  const [paydayDay, setPaydayDay] = useState(initial.paydayDay);
  const [result, setResult] = useState<Result>(null);
  const [pending, startTransition] = useTransition();
  const refresh = useProfileRefresh();
  const dirty =
    employerName !== initial.employerName ||
    monthlyAmount !== initial.monthlyAmount ||
    paydayDay !== initial.paydayDay;

  return (
    <Section
      title="Salary Income Source"
      action={dirty ? <SaveButton pending={pending} form="income-source" /> : null}
    >
      <form
        id="income-source"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          startTransition(async () => {
            const res = await saveIncomeAction({ employerName, monthlyAmount, paydayDay });
            setResult(res);
            if (res.ok) {
              toast.success("Salary details saved");
              refresh();
            }
          });
        }}
        className="flex flex-col gap-2.5"
      >
        {result && !result.ok && !Object.keys(result.error.fieldErrors ?? {}).length && (
          <Alert variant="error" live>
            {result.error.message}
          </Alert>
        )}
        <FormField label="Employer" error={fieldError(result, "employerName")}>
          <Input
            value={employerName}
            onChange={(e) => setEmployerName(e.currentTarget.value)}
            maxLength={120}
            autoComplete="organization"
            className={FIELD}
          />
        </FormField>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="Monthly Salary Amount" error={fieldError(result, "monthlyAmount")}>
            <div className="focus-within:ring-focus-ring flex h-15 overflow-hidden rounded-[12px] border border-border-input bg-white shadow-xs focus-within:ring-2">
              <span className="flex w-[72px] shrink-0 items-center border-r border-border-input pl-3.5 text-md text-text">
                NGN
              </span>
              <AmountInput
                symbol="inline"
                value={monthlyAmount}
                onValueChange={setMonthlyAmount}
                placeholder="₦850,000"
                className="h-full! flex-1 rounded-none border-0 shadow-none focus-within:ring-0"
              />
            </div>
          </FormField>
          <FormField label="Expected Payday Day of Month" error={fieldError(result, "paydayDay")}>
            <Select
              value={paydayDay}
              onValueChange={setPaydayDay}
              placeholder="Choose a day"
              options={Array.from({ length: 31 }, (_, i) => ({
                value: String(i + 1),
                label: ordinal(i + 1),
              }))}
              className={FIELD}
            />
          </FormField>
        </div>
      </form>
    </Section>
  );
}

const CHANNEL_TABS: { value: NotificationChannel; label: string }[] = [
  { value: "push", label: "Push Notifications" },
  { value: "sms", label: "SMS Alerts" },
  { value: "email", label: "Email Notifications" },
];

const EVENT_FALLBACK: Record<NotificationEvent, string> = {
  salaryReceived: "Salary received in your PaySplit account",
  splitCompleted: "Split rules ran and money was distributed",
  transferUpdates: "Beneficiary transfer succeeded, failed or was reversed",
  accountUpdates: "Security and account updates (KYC, password, setup)",
};

/**
 * Figma "Notifications": Push / SMS / Email tabs, then one toggle per event. A toggle
 * saves at once. Channels the API doesn't deliver yet say so (only email today).
 */
function Notifications({ profile }: { profile: Profile }) {
  const prefs = profile.notificationPreferences;
  const [channel, setChannel] = useState<NotificationChannel>("push");
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const delivered = prefs?.deliveredChannels ?? ["email"];

  const value = (event: NotificationEvent) =>
    overrides[`${channel}.${event}`] ?? prefs?.preferences?.[channel]?.[event] ?? false;

  const toggle = async (event: NotificationEvent, enabled: boolean) => {
    const key = `${channel}.${event}`;
    setOverrides((prev) => ({ ...prev, [key]: enabled }));
    setSaving(key);
    const res = await setNotificationPreferenceAction({ channel, event, enabled });
    setSaving(null);
    if (!res.ok) {
      setOverrides((prev) => ({ ...prev, [key]: !enabled }));
      toast.error(res.error.message);
    }
  };

  return (
    <Section title="Notifications">
      <div className="flex flex-col gap-5">
        <div
          role="tablist"
          aria-label="Notification channel"
          className="inline-flex flex-wrap self-start rounded-[14px] bg-tab-track p-[3px]"
        >
          {CHANNEL_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={channel === tab.value}
              onClick={() => setChannel(tab.value)}
              className={cn(
                "h-[37px] cursor-pointer rounded-[12px] border border-transparent px-3 font-dm text-sm leading-[1.5] text-text-tertiary",
                channel === tab.value &&
                  "border-white bg-[rgb(51_167_245/0.05)] font-medium text-text-link",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {!delivered.includes(channel) && (
          <p className="-mt-2 text-sm text-text-tertiary">
            {channel === "push" ? "Push notifications aren’t" : "SMS alerts aren’t"} sent yet. Your
            choices are saved for when they are.
          </p>
        )}
        <ul role="tabpanel" aria-label={CHANNEL_TABS.find((t) => t.value === channel)?.label}>
          {NOTIFICATION_EVENTS.map((event) => {
            const label = prefs?.topics?.[event] ?? EVENT_FALLBACK[event];
            const on = value(event);
            return (
              <li key={event} className="flex items-center justify-between gap-4 py-[5px]">
                <span id={`pref-${event}`} className="text-md leading-[1.45] text-black">
                  {label}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  aria-labelledby={`pref-${event}`}
                  disabled={saving === `${channel}.${event}`}
                  onClick={() => void toggle(event, !on)}
                  className={cn(
                    "relative inline-flex h-[22px] w-[41px] shrink-0 cursor-pointer items-center rounded-full p-[2px] transition-colors disabled:cursor-wait",
                    on ? "bg-text-link" : "bg-[#f2f2f2]",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "block size-[18px] rounded-full bg-[#f8f8f8] shadow-[0_1px_2px_rgb(0_0_0/0.15)] transition-transform",
                      on && "translate-x-[19px]",
                    )}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </Section>
  );
}

/** Figma "Security": Password, "Last updated dd.MM.yyyy" and "Change password". */
function Security({ profile }: { profile: Profile }) {
  const [open, setOpen] = useState(false);
  const updated = profile.security?.passwordLastUpdated ?? profile.user?.passwordSetAt;
  return (
    <Section title="Security">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-md leading-[1.45] text-black">Password</p>
          {typeof updated === "string" && (
            <p className="text-sm leading-[1.45] text-text-tertiary">
              Last updated {format(parseISO(updated), "dd.MM.yyyy")}
            </p>
          )}
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => setOpen(true)}
          className="h-10! rounded-[12px] border-[1.5px] border-text-link bg-white px-6 font-dm text-sm leading-4 font-normal text-text-link hover:bg-[rgb(51_167_245/0.05)]"
        >
          Change password
        </Button>
      </div>
      <ChangePasswordDialog open={open} onOpenChange={setOpen} />
    </Section>
  );
}
