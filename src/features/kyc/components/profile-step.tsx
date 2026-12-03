"use client";

import { useActionState, useState } from "react";

import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { defaultDialCodes, PhoneInput, type DialCode } from "@/components/ui/phone-input";
import { Select } from "@/components/ui/select";
import { AuthActionError, authFieldError } from "@/features/auth/components/action-feedback";
import { saveKycProfileAction, type KycActionState } from "@/features/kyc/actions";
import type { Country } from "@/features/kyc/schemas";

import { StepHeading } from "./kyc-flow";
import type { KycView } from "./types";

/** "+234 803 456 7890" / "08034567890" → national digits without the trunk 0. */
export function nationalDigits(phone: string, dialCode: string): string {
  const digits = phone.replace(/\D/g, "");
  const dial = dialCode.replace(/\D/g, "");
  const national =
    digits.startsWith(dial) && phone.trim().startsWith("+") ? digits.slice(dial.length) : digits;
  return national.replace(/^0+/, "");
}

/**
 * Step 1, Figma "Profile Basics": country and mobile number. The number is sent in
 * international format (`+234…`), which the API accepts for any country.
 */
export function ProfileStep({ view, countries }: { view: KycView; countries: Country[] }) {
  const [state, action, pending] = useActionState<KycActionState, FormData>(
    saveKycProfileAction,
    null,
  );
  const [country, setCountry] = useState(view.countryCode ?? countries[0]?.code ?? "NG");
  const selected = countries.find((c) => c.code === country);
  const [phone, setPhone] = useState(() =>
    view.phoneNumber && selected ? nationalDigits(view.phoneNumber, selected.dialCode) : "",
  );

  const dialCodes: DialCode[] = countries.map((c) => ({
    country: c.code,
    code: c.dialCode,
    name: c.name,
    flag: defaultDialCodes.find((d) => d.country === c.code)?.flag ?? "",
  }));
  const international =
    selected && phone ? `${selected.dialCode}${nationalDigits(phone, selected.dialCode)}` : "";

  return (
    <form action={action} className="flex flex-1 flex-col gap-10 lg:gap-[43px]">
      <StepHeading
        title="Profile Basics"
        description="Select your operating region and default currency for salary processing."
      />
      <input type="hidden" name="countryCode" value={country} />
      <input type="hidden" name="phoneNumber" value={international} />

      <div className="flex flex-col gap-6">
        <AuthActionError state={state} />
        <FormField label="Country" required error={authFieldError(state, "countryCode")}>
          <Select
            value={country}
            onValueChange={setCountry}
            disabled={pending}
            options={countries.map((c) => ({ value: c.code, label: c.name }))}
            placeholder="Select your country"
            className="h-15! rounded-lg"
          />
        </FormField>
        <FormField
          label="Mobile Phone Number"
          required
          error={authFieldError(state, "phoneNumber")}
        >
          <PhoneInput
            country={country}
            onCountryChange={setCountry}
            dialCodes={dialCodes}
            value={phone}
            onChange={(event) => setPhone(event.currentTarget.value)}
            placeholder="803 456 7890"
            disabled={pending}
            required
            className="h-15! rounded-lg"
          />
        </FormField>
      </div>

      <Button type="submit" fullWidth loading={pending} className="mt-auto h-15! rounded-lg">
        Continue
      </Button>
    </form>
  );
}
