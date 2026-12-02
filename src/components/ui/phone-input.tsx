"use client";

import { ArrowDown2 } from "iconsax-reactjs";
import { Select as SelectPrimitive } from "radix-ui";

import { cn } from "@/lib/utils/cn";

import { fieldGroupClasses } from "./input";
import { SelectContent, SelectItem } from "./select";

export interface DialCode {
  /** ISO 3166-1 alpha-2, also the Select value. */
  country: string;
  /** e.g. "+234". */
  code: string;
  name: string;
  flag: string;
}

export const defaultDialCodes: DialCode[] = [
  { country: "NG", code: "+234", name: "Nigeria", flag: "🇳🇬" },
  { country: "GH", code: "+233", name: "Ghana", flag: "🇬🇭" },
  { country: "KE", code: "+254", name: "Kenya", flag: "🇰🇪" },
  { country: "ZA", code: "+27", name: "South Africa", flag: "🇿🇦" },
  { country: "GB", code: "+44", name: "United Kingdom", flag: "🇬🇧" },
  { country: "US", code: "+1", name: "United States", flag: "🇺🇸" },
];

export interface PhoneInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type" | "prefix"
> {
  /** Selected country (ISO alpha-2). */
  country?: string;
  onCountryChange?: (country: string) => void;
  dialCodes?: DialCode[];
  ref?: React.Ref<HTMLInputElement>;
}

/**
 * Phone number with a dial-code prefix (Figma KYC "Profile Basics").
 * The `id` and ARIA props go to the number field so a FormField label names it;
 * the dial-code picker has its own accessible name.
 */
export function PhoneInput({
  country = "NG",
  onCountryChange,
  dialCodes = defaultDialCodes,
  className,
  disabled,
  ...inputProps
}: PhoneInputProps) {
  const selected = dialCodes.find((d) => d.country === country) ?? dialCodes[0];

  return (
    <div className={cn(fieldGroupClasses, "h-input", className)}>
      <SelectPrimitive.Root value={country} onValueChange={onCountryChange} disabled={disabled}>
        <SelectPrimitive.Trigger
          aria-label={`Country code, ${selected?.name ?? ""} ${selected?.code ?? ""}`.trim()}
          className="flex h-full shrink-0 cursor-pointer items-center gap-1.5 rounded-l-input pr-2 pl-3.5 text-md outline-none focus-visible:outline-none disabled:cursor-not-allowed"
        >
          {/* Figma shows the dial code only; flags stay in the list below. */}
          <span className="tabular-nums">{selected?.code}</span>
          <ArrowDown2 size={16} aria-hidden="true" className="text-text-muted" />
        </SelectPrimitive.Trigger>
        <SelectContent>
          {dialCodes.map((d) => (
            <SelectItem key={d.country} value={d.country}>
              <span aria-hidden="true">{d.flag}</span> {d.name} ({d.code})
            </SelectItem>
          ))}
        </SelectContent>
      </SelectPrimitive.Root>
      {/* Figma: the divider runs the full height of the field, top border to bottom border. */}
      <span aria-hidden="true" className="w-px self-stretch bg-border-input" />
      <input
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        disabled={disabled}
        className="h-full min-w-0 flex-1 bg-transparent px-3 tabular-nums outline-none focus-visible:outline-none disabled:cursor-not-allowed disabled:text-text-subtle"
        {...inputProps}
      />
    </div>
  );
}
