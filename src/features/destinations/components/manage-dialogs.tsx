"use client";

import { useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { AmountInput } from "@/components/ui/amount-input";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { toast } from "@/components/ui/toaster";
import { updateBeneficiaryAction } from "@/features/beneficiaries/actions";
import type { Beneficiary } from "@/features/beneficiaries/schemas";
import type { Category } from "@/features/categories/schemas";
import { moveWalletFundsAction } from "@/features/wallets/actions";
import type { ActionResult } from "@/lib/api/action";
import { formatKobo, type Kobo } from "@/lib/money";

import { useDestinationsRefresh } from "./create-flows";
import { FormDialog } from "./form-dialog";

type Result = ActionResult<unknown> | null;
const FIELD = "h-15! rounded-lg";

function fieldError(result: Result, name: string) {
  return result && !result.ok ? result.error.fieldErrors?.[name]?.[0] : undefined;
}

function Footer({
  pending,
  submitLabel,
  onCancel,
}: {
  pending: boolean;
  submitLabel: string;
  onCancel: () => void;
}) {
  return (
    <div className="flex gap-3 border-t border-border p-6">
      <Button
        type="button"
        variant="outline"
        onClick={onCancel}
        disabled={pending}
        className="h-15! min-w-0 flex-1 rounded-lg border border-border-input bg-white text-md font-normal text-neutral-text hover:bg-ink-50"
      >
        Cancel
      </Button>
      <Button type="submit" loading={pending} className="h-15! min-w-0 flex-1 rounded-lg text-md">
        {submitLabel}
      </Button>
    </div>
  );
}

/**
 * "Edit beneficiary" (not drawn in Figma, G-41): category, narration and Active /
 * Paused (paused = skipped by splits). Bank and account can't change upstream.
 */
export function EditBeneficiaryDialog({
  beneficiary,
  categories,
  onClose,
}: {
  beneficiary: Beneficiary | null;
  categories: Category[];
  onClose: () => void;
}) {
  return (
    <FormDialog
      open={beneficiary !== null}
      onOpenChange={(open) => !open && onClose()}
      title="Edit Beneficiary"
    >
      {beneficiary && (
        <EditBeneficiaryForm
          key={beneficiary.id}
          beneficiary={beneficiary}
          categories={categories}
          onClose={onClose}
        />
      )}
    </FormDialog>
  );
}

function EditBeneficiaryForm({
  beneficiary,
  categories,
  onClose,
}: {
  beneficiary: Beneficiary;
  categories: Category[];
  onClose: () => void;
}) {
  const [categoryId, setCategoryId] = useState(
    beneficiary.category?.id ?? beneficiary.categoryId ?? "",
  );
  const [narration, setNarration] = useState(beneficiary.narration ?? "");
  const [status, setStatus] = useState(beneficiary.status === "paused" ? "paused" : "active");
  const [result, setResult] = useState<Result>(null);
  const [pending, startTransition] = useTransition();
  const refresh = useDestinationsRefresh();

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const res = await updateBeneficiaryAction({
            id: beneficiary.id,
            categoryId: categoryId || undefined,
            narration,
            status: status as "active" | "paused",
          });
          setResult(res);
          if (res.ok) {
            toast.success("Beneficiary updated");
            refresh();
            onClose();
          }
        });
      }}
    >
      <div className="flex flex-col gap-5 px-6 pt-7 pb-8">
        {result && !result.ok && !Object.keys(result.error.fieldErrors ?? {}).length && (
          <Alert variant="error" live>
            {result.error.message}
          </Alert>
        )}
        <div className="rounded-[12px] bg-[#f6f8fc] px-4 py-3 text-sm">
          <p className="font-medium text-text">{beneficiary.accountName ?? "Beneficiary"}</p>
          <p className="text-text-table-header">
            {beneficiary.bankName} · {beneficiary.maskedAccountNumber ?? beneficiary.accountNumber}
          </p>
        </div>
        <FormField label="Select Category" error={fieldError(result, "categoryId")}>
          <Select
            value={categoryId}
            onValueChange={setCategoryId}
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
            className={FIELD}
          />
        </FormField>
        <FormField
          label="Payment Narration / Reference Note (optional)"
          error={fieldError(result, "narration")}
        >
          <Input
            value={narration}
            onChange={(e) => setNarration(e.currentTarget.value)}
            maxLength={100}
            placeholder="e.g., payment for rent"
            className={FIELD}
          />
        </FormField>
        <FormField
          label="Status"
          description="Paused beneficiaries are skipped when your salary is split."
          group
        >
          <SegmentedControl
            value={status}
            onValueChange={setStatus}
            options={[
              { value: "active", label: "Active" },
              { value: "paused", label: "Paused" },
            ]}
            className="self-start"
          />
        </FormField>
      </div>
      <Footer pending={pending} submitLabel="Save changes" onCancel={onClose} />
    </form>
  );
}

/**
 * Figma "Move" (no modal drawn, G-41): move money from a wallet back to the salary
 * account, up to the available balance (PRD: amounts above it are rejected).
 */
export function MoveFundsDialog({
  open,
  onOpenChange,
  walletId,
  walletName,
  available,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  walletId: string;
  walletName: string;
  available: number;
}) {
  const [amount, setAmount] = useState("");
  const [result, setResult] = useState<Result>(null);
  const [pending, startTransition] = useTransition();
  const refresh = useDestinationsRefresh();
  const availableText = formatKobo(available as Kobo, { decimals: "auto" });

  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title="Move to Salary Account">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const res = await moveWalletFundsAction({ id: walletId, amount });
            setResult(res);
            if (res.ok) {
              toast.success(`Moved ${amount} to your salary account`);
              setAmount("");
              refresh();
              onOpenChange(false);
            }
          });
        }}
      >
        <div className="flex flex-col gap-5 px-6 pt-7 pb-8">
          {result && !result.ok && !result.error.fieldErrors?.amount && (
            <Alert variant="error" live>
              {result.error.message}
            </Alert>
          )}
          <div className="flex items-center justify-between rounded-[12px] bg-[#f6f8fc] px-4 py-3 text-sm">
            <span className="text-text-table-header">Available in {walletName}</span>
            <span className="font-semibold text-text tabular-nums">{availableText}</span>
          </div>
          <FormField label="Amount to move" required error={fieldError(result, "amount")}>
            <AmountInput
              symbol="inline"
              value={amount}
              onValueChange={setAmount}
              placeholder={`e.g ${availableText}`}
              className={FIELD}
            />
          </FormField>
          <button
            type="button"
            disabled={available <= 0}
            onClick={() => setAmount(availableText)}
            className="-mt-2 self-start text-sm font-medium text-text-link hover:underline disabled:opacity-50"
          >
            Move everything ({availableText})
          </button>
        </div>
        <Footer pending={pending} submitLabel="Move" onCancel={() => onOpenChange(false)} />
      </form>
    </FormDialog>
  );
}

/**
 * Delete confirmation (not drawn, G-41), styled like Figma's sign-out confirm and
 * pinned to the top-right.
 */
export function ConfirmDeleteDialog({
  open,
  onOpenChange,
  title,
  body,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  body: string;
  /** Resolves to an error message to show, or null on success. */
  onConfirm: () => Promise<string | null>;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setError(null);
        onOpenChange(next);
      }}
    >
      <AlertDialogContent
        placement="top-right"
        inset={28}
        className="w-[calc(100%-2rem)] max-w-[400px] items-stretch gap-0 rounded-[20px] bg-white p-0 text-left shadow-[0_20px_24px_-4px_rgb(16_24_40/0.1),0_8px_8px_-4px_rgb(16_24_40/0.04)]"
      >
        <div className="flex flex-col gap-1 px-6 pt-6 pb-5">
          <AlertDialogTitle className="text-lg leading-7 font-medium text-[#101828]">
            {title}
          </AlertDialogTitle>
          <AlertDialogDescription className="mt-0 text-sm leading-5 text-[#475467]">
            {body}
          </AlertDialogDescription>
          {error && (
            <Alert variant="error" live className="mt-3">
              {error}
            </Alert>
          )}
        </div>
        <div className="border-t border-[#e4e7ec] p-6">
          <AlertDialogFooter className="grid-cols-2 gap-3">
            <AlertDialogCancel
              disabled={pending}
              className="h-15! rounded-[12px] border border-border-input bg-white text-md font-normal text-[#344054] shadow-xs hover:bg-ink-50"
            >
              Cancel
            </AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              loading={pending}
              onClick={() =>
                startTransition(async () => {
                  const message = await onConfirm();
                  if (message) setError(message);
                  else onOpenChange(false);
                })
              }
              className="h-15! rounded-[12px] text-md font-medium shadow-xs"
            >
              Delete
            </Button>
          </AlertDialogFooter>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
