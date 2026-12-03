"use client";

import { startTransition, useActionState, useId, useState } from "react";
import { DocumentUpload, TickCircle } from "iconsax-reactjs";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { RadioCardGroup } from "@/components/ui/radio-card-group";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { AuthActionError, authFieldError } from "@/features/auth/components/action-feedback";
import {
  submitInternationalIdentityAction,
  verifyNigeriaIdentityAction,
  type KycActionState,
} from "@/features/kyc/actions";
import { prepareKycImage } from "@/features/kyc/image";
import { countryRegion, type Country, type CountryRegion } from "@/features/kyc/schemas";
import { cn } from "@/lib/utils/cn";

import { StepHeading } from "./kyc-flow";
import type { KycView } from "./types";

const NIGERIA_METHODS = {
  bvn: {
    label: "Bank Verification Number (BVN)",
    short: "BVN",
    hint: "Dial *565*0# on your registered mobile number to check BVN.",
  },
  nin: {
    label: "National ID (NIN)",
    short: "NIN",
    hint: "Dial *346# on your registered mobile number to check NIN.",
  },
} as const;

const DOCUMENTS = {
  passport: { label: "Passport", back: false },
  drivers_license: { label: "Driver’s License", back: true },
} as const;

/** Step 2, Figma "Select Verification Region": Nigeria (BVN/NIN) or international document. */
export function IdentityStep({ view, countries }: { view: KycView; countries: Country[] }) {
  const country = countries.find((c) => c.code === view.countryCode);
  const [region, setRegion] = useState<CountryRegion>(
    view.identityRegion === "international" || view.identityRegion === "nigeria"
      ? view.identityRegion
      : country
        ? countryRegion(country)
        : "nigeria",
  );
  const methodLabelId = useId();
  const inReview = [
    "pending_review",
    "in_review",
    "under_review",
    "processing",
    "submitted",
  ].includes((view.identity.status ?? "").toLowerCase());

  return (
    <div className="flex flex-1 flex-col gap-10 lg:gap-[43px]">
      <StepHeading
        title="Select Verification Region"
        description="Provide government identification credentials corresponding to your country."
      />
      {inReview ? (
        <Alert variant="info">
          We’re checking your document with the verification provider. This page updates when the
          result is in.
        </Alert>
      ) : (
        <div className="flex flex-1 flex-col gap-6">
          <RadioCardGroup
            aria-label="Verification region"
            className="font-dm"
            value={region}
            onValueChange={(value) => setRegion(value as CountryRegion)}
            options={[
              { value: "nigeria", title: "Nigeria Identity", description: "BVN + NIN" },
              {
                value: "international",
                title: "International ID",
                description: "Passport / Driver’s License",
              },
            ]}
          />
          {region === "nigeria" ? (
            <NigeriaForm methodLabelId={methodLabelId} view={view} />
          ) : (
            <InternationalForm methodLabelId={methodLabelId} />
          )}
        </div>
      )}
    </div>
  );
}

function AttemptsLeft({ view }: { view: KycView }) {
  const { attemptsRemaining, retryAvailableAt } = view.identity;
  if (attemptsRemaining === null) return null;
  if (attemptsRemaining === 0) {
    const when = retryAvailableAt ? new Date(retryAvailableAt).toLocaleString() : "tomorrow";
    return (
      <Alert variant="warning">
        You’ve used today’s verification attempts. Try again after {when}.
      </Alert>
    );
  }
  return attemptsRemaining < 3 ? (
    <p className="text-sm text-text-muted">
      {attemptsRemaining} {attemptsRemaining === 1 ? "attempt" : "attempts"} left today.
    </p>
  ) : null;
}

function NigeriaForm({ methodLabelId, view }: { methodLabelId: string; view: KycView }) {
  const [state, action, pending] = useActionState<KycActionState, FormData>(
    verifyNigeriaIdentityAction,
    null,
  );
  const [method, setMethod] = useState<keyof typeof NIGERIA_METHODS>(
    view.identityMethod === "nin" ? "nin" : "bvn",
  );
  const [idNumber, setIdNumber] = useState("");
  const config = NIGERIA_METHODS[method];
  const outOfAttempts = view.identity.attemptsRemaining === 0;

  return (
    <form action={action} className="flex flex-1 flex-col gap-6">
      <input type="hidden" name="method" value={method} />
      <div className="flex flex-col gap-1.5">
        <p id={methodLabelId} className="text-sm font-medium text-ink-700">
          Select Identity Verification Method <span aria-hidden="true">*</span>
        </p>
        <SegmentedControl
          className="self-start"
          aria-labelledby={methodLabelId}
          value={method}
          onValueChange={(value) => setMethod(value as keyof typeof NIGERIA_METHODS)}
          options={Object.entries(NIGERIA_METHODS).map(([value, m]) => ({ value, label: m.label }))}
        />
      </div>
      <FormField
        label={`${config.short} number`}
        hideLabel
        error={authFieldError(state, "idNumber")}
        description={`${config.hint} Your identifier is strictly encrypted and transmitted via secure TLS to the approved verification provider. It is never logged in plaintext.`}
      >
        <Input
          name="idNumber"
          inputMode="numeric"
          autoComplete="off"
          maxLength={11}
          placeholder="e.g. 22234918239"
          value={idNumber}
          onChange={(event) => setIdNumber(event.currentTarget.value.replace(/\D/g, ""))}
          disabled={pending || outOfAttempts}
          required
          className="h-15! rounded-lg"
        />
      </FormField>
      <AuthActionError state={state} />
      <AttemptsLeft view={view} />
      <Button
        type="submit"
        fullWidth
        loading={pending}
        disabled={idNumber.length !== 11 || outOfAttempts}
        className="mt-auto h-15! rounded-lg"
      >
        Verify {config.short}
      </Button>
    </form>
  );
}

function InternationalForm({ methodLabelId }: { methodLabelId: string }) {
  const [state, action, pending] = useActionState<KycActionState, FormData>(
    submitInternationalIdentityAction,
    null,
  );
  const [documentType, setDocumentType] = useState<keyof typeof DOCUMENTS>("passport");
  const [front, setFront] = useState<File | null>(null);
  const [back, setBack] = useState<File | null>(null);
  const [prepError, setPrepError] = useState<string | null>(null);
  const needsBack = DOCUMENTS[documentType].back;

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!front || (needsBack && !back)) return;
    const body = new FormData();
    body.set("documentType", documentType);
    body.set("front", front);
    if (needsBack && back) body.set("back", back);
    startTransition(() => action(body));
  };

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <p id={methodLabelId} className="text-sm font-medium text-ink-700">
          Select Identity Verification Method <span aria-hidden="true">*</span>
        </p>
        <SegmentedControl
          className="self-start"
          aria-labelledby={methodLabelId}
          value={documentType}
          onValueChange={(value) => setDocumentType(value as keyof typeof DOCUMENTS)}
          options={Object.entries(DOCUMENTS).map(([value, d]) => ({ value, label: d.label }))}
        />
      </div>
      <DocumentDropzone
        label={needsBack ? "Front of the document" : "Photo page"}
        file={front}
        disabled={pending}
        onFile={setFront}
        onError={setPrepError}
      />
      {needsBack && (
        <DocumentDropzone
          label="Back of the document"
          file={back}
          disabled={pending}
          onFile={setBack}
          onError={setPrepError}
        />
      )}
      {prepError && (
        <Alert variant="error" live>
          {prepError}
        </Alert>
      )}
      <AuthActionError state={state} />
      <Button
        type="submit"
        fullWidth
        loading={pending}
        disabled={!front || (needsBack && !back)}
        className="mt-auto h-15! rounded-lg"
      >
        Submit for verification
      </Button>
    </form>
  );
}

/** Figma upload box: "Click to upload or drag and drop · PNG, JPG (up to 2MB)". */
function DocumentDropzone({
  label,
  file,
  disabled,
  onFile,
  onError,
}: {
  label: string;
  file: File | null;
  disabled?: boolean;
  onFile: (file: File | null) => void;
  onError: (message: string | null) => void;
}) {
  const inputId = useId();
  const [dragging, setDragging] = useState(false);

  const accept = async (raw: File | undefined) => {
    if (!raw) return;
    onError(null);
    try {
      onFile(await prepareKycImage(raw, raw.name));
    } catch (error) {
      onFile(null);
      onError(error instanceof Error ? error.message : "That file can’t be used.");
    }
  };

  return (
    // Drag-and-drop is a pointer extra; the label + file input is the keyboard path.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <label
      htmlFor={inputId}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        void accept(event.dataTransfer.files[0]);
      }}
      className={cn(
        "flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-card-border-soft px-6 py-4 text-center transition-colors",
        "has-[:focus-visible]:border-brand",
        dragging && "border-brand bg-primary-50",
        disabled && "cursor-not-allowed opacity-60",
      )}
    >
      <span className="sr-only">{label}</span>
      <span className="mb-2 flex size-10 items-center justify-center rounded-full bg-ink-100 text-text-muted">
        {file ? (
          <TickCircle
            size={20}
            variant="Bold"
            aria-hidden="true"
            className="text-success-text"
            color="currentColor"
          />
        ) : (
          <DocumentUpload size={20} aria-hidden="true" />
        )}
      </span>
      {file ? (
        <span className="text-sm font-medium text-text">
          {file.name} <span className="font-normal text-text-subtle">· Click to replace</span>
        </span>
      ) : (
        <span className="text-sm text-text-muted">
          <span className="font-semibold text-brand-strong">Click to upload</span> or drag and drop
        </span>
      )}
      <span className="text-xs text-text-subtle">{label} · PNG, JPG (up to 2MB)</span>
      <input
        id={inputId}
        type="file"
        accept="image/png,image/jpeg"
        disabled={disabled}
        className="sr-only"
        onChange={(event) => void accept(event.currentTarget.files?.[0])}
      />
    </label>
  );
}
