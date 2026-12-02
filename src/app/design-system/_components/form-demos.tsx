"use client";

import { Sms } from "iconsax-reactjs";
import { useState } from "react";

import { AmountInput, PercentInput } from "@/components/ui/amount-input";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { OtpInput } from "@/components/ui/otp-input";
import { PasswordInput, PasswordRequirements } from "@/components/ui/password-input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const banks: ComboboxOption[] = [
  "Access Bank",
  "Citibank Nigeria",
  "Ecobank Nigeria",
  "Fidelity Bank",
  "First Bank of Nigeria",
  "First City Monument Bank",
  "Globus Bank",
  "Guaranty Trust Bank",
  "Keystone Bank",
  "Kuda Microfinance Bank",
  "Moniepoint Microfinance Bank",
  "OPay",
  "PalmPay",
  "Polaris Bank",
  "Providus Bank",
  "Stanbic IBTC Bank",
  "Standard Chartered Bank",
  "Sterling Bank",
  "Union Bank of Nigeria",
  "United Bank for Africa",
  "Unity Bank",
  "Wema Bank",
  "Zenith Bank",
].map((label, i) => ({ value: String(i + 1).padStart(3, "0"), label }));
banks[7] = { ...banks[7]!, keywords: "GTBank GTCO" };
banks[19] = { ...banks[19]!, keywords: "UBA" };

const categories = [
  { value: "savings", label: "Savings" },
  { value: "bills", label: "Bills" },
  { value: "travel", label: "Travel" },
  { value: "emergency", label: "Emergency fund" },
];

export function FormDemos() {
  const [password, setPassword] = useState("Split2026");
  const [country, setCountry] = useState("NG");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("250000");
  const [percent, setPercent] = useState("15");
  const [otp, setOtp] = useState("");
  const [bank, setBank] = useState<string | null>(null);
  const [category, setCategory] = useState<string>();

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <FormField label="Email address" description="We'll send a 6-digit code to this address.">
        <Input type="email" placeholder="olivia@example.com" autoComplete="email" />
      </FormField>

      <FormField label="Email address" error="Enter a valid email address" required>
        <Input
          type="email"
          defaultValue="olivia@"
          startAdornment={<Sms size={18} aria-hidden="true" />}
        />
      </FormField>

      <FormField label="Employer name" optional>
        <Input placeholder="e.g. Talent Nation" />
      </FormField>

      <FormField label="Account name" description="Resolved from the bank. Not editable.">
        <Input defaultValue="OLIVIA RHYE" disabled />
      </FormField>

      <div className="flex flex-col gap-3">
        <FormField label="Password" required>
          <PasswordInput
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            aria-describedby="ds-password-rules"
          />
        </FormField>
        <PasswordRequirements id="ds-password-rules" value={password} />
      </div>

      <FormField label="Narration" description="Shown on the recipient's statement.">
        <Textarea placeholder="Monthly upkeep" rows={3} />
      </FormField>

      <FormField label="Phone number">
        <PhoneInput
          country={country}
          onCountryChange={setCountry}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="801 234 5678"
        />
      </FormField>

      <FormField label="Monthly salary (₦)" description="Before any splits.">
        <AmountInput value={amount} onValueChange={setAmount} placeholder="0.00" />
      </FormField>

      <FormField label="Percentage of salary">
        <PercentInput value={percent} onValueChange={setPercent} placeholder="0" />
      </FormField>

      <FormField label="Wallet category">
        <Select
          options={categories}
          value={category}
          onValueChange={setCategory}
          placeholder="Select a category"
        />
      </FormField>

      <FormField label="Bank" description="Type to search 23 banks.">
        <Combobox options={banks} value={bank} onValueChange={setBank} placeholder="Search banks" />
      </FormField>

      <FormField
        label="Verification code"
        description={otp.length === 6 ? `Code entered: ${otp}` : "Paste or type the 6-digit code."}
        group
      >
        <OtpInput value={otp} onChange={setOtp} />
      </FormField>

      <FormField label="Verification code" error="That code has expired. Request a new one." group>
        <OtpInput defaultValue="4821" />
      </FormField>
    </div>
  );
}
