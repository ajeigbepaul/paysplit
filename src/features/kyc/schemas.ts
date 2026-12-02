import { z } from "zod";
import { MB, idNumberSchema, imageFileSchema } from "@/lib/api/schema-helpers";

/** KYC (api-analysis §2; API-FINDINGS A7–A10). */

// ---------------------------------------------------------------------------
// Countries (public, cached with 'use cache'; shape confirmed live 2026-12-02)
// ---------------------------------------------------------------------------

export const COUNTRY_REGIONS = ["nigeria", "international"] as const;
export type CountryRegion = (typeof COUNTRY_REGIONS)[number];

export const NIGERIA_ID_METHODS = ["bvn", "nin"] as const;
export const DOCUMENT_TYPES = ["passport", "drivers_license"] as const;

export const countrySchema = z.looseObject({
  code: z.string().length(2),
  name: z.string().min(1),
  dialCode: z.string().regex(/^\+\d{1,4}$/),
  currency: z.string().min(1),
  /** `nigeria` → BVN/NIN step; `international` → document upload. */
  region: z.string().min(1),
  /** ID methods for the step-2 selector (`bvn`, `nin`, `passport`, `drivers_license`). */
  methods: z.array(z.string()),
});

export const countriesSchema = z.array(countrySchema);
export type Country = z.infer<typeof countrySchema>;

/** Which step-2 branch a country uses. Unknown regions fall back to document upload. */
export function countryRegion(country: Pick<Country, "region">): CountryRegion {
  return country.region === "nigeria" ? "nigeria" : "international";
}

// ---------------------------------------------------------------------------
// Status (GET /kyc/status; values undocumented → mappers with `unknown`, A8)
// ---------------------------------------------------------------------------

/** One identity or liveness step in `GET /kyc/status` (shape recorded live 2026-12-02). */
export const kycCheckSchema = z.looseObject({
  status: z.string().optional(),
  failureReason: z.string().nullable().optional(),
  attemptsRemaining: z.number().int().min(0).nullable().optional(),
  /** When the daily attempt limit resets (ISO date). */
  retryAvailableAt: z.string().nullable().optional(),
});

/**
 * `GET /kyc/status`, recorded live 2026-12-02:
 * `{ kycStatus, currentStep: "profile" | …, steps: { profile, identity, liveness }, onboarding }`.
 * `status` is accepted as an alias of `kycStatus` for older payloads.
 */
export const kycStatusSchema = z
  .looseObject({
    kycStatus: z.string().optional(),
    status: z.string().optional(),
    currentStep: z.union([z.string(), z.number()]).nullable().optional(),
    steps: z
      .looseObject({
        profile: z
          .looseObject({
            completed: z.boolean().optional(),
            countryCode: z.string().nullable().optional(),
            phoneNumber: z.string().nullable().optional(),
            currencyCode: z.string().nullable().optional(),
          })
          .optional(),
        identity: kycCheckSchema
          .extend({
            region: z.string().nullable().optional(),
            method: z.string().nullable().optional(),
            maskedIdNumber: z.string().nullable().optional(),
          })
          .optional(),
        liveness: kycCheckSchema.optional(),
      })
      .optional(),
  })
  .transform(({ kycStatus, status, ...rest }) => ({ ...rest, status: kycStatus ?? status }));

export type KycStatusResponse = z.infer<typeof kycStatusSchema>;

// ---------------------------------------------------------------------------
// Requests
// ---------------------------------------------------------------------------

/**
 * `PUT /kyc/profile` (Step 1). The OpenAPI shows the wrong DTO (A7); `countryCode` is our
 * best guess until verified against the sandbox. Phone: international or local format.
 */
export const kycProfileRequestSchema = z.object({
  countryCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/, "Choose your country"),
  phoneNumber: z
    .string()
    .trim()
    .regex(/^\+?[0-9][0-9\s-]{5,18}[0-9]$/, "Enter a valid phone number"),
});

/** `POST /kyc/identity/nigeria` and `POST /salary-account/identity` (NigeriaIdentityDto). */
export const nigeriaIdentityRequestSchema = z.object({
  method: z.enum(NIGERIA_ID_METHODS),
  idNumber: idNumberSchema,
});

export const KYC_IMAGE_TYPES = ["image/png", "image/jpeg"] as const;
export const KYC_MAX_FILE_BYTES = 2 * MB;
const kycImage = imageFileSchema(KYC_IMAGE_TYPES, KYC_MAX_FILE_BYTES);

/** `POST /kyc/identity/international` (multipart). `back` only for two-sided documents. */
export const internationalIdentityRequestSchema = z.object({
  documentType: z.enum(DOCUMENT_TYPES),
  front: kycImage,
  back: kycImage.optional(),
});

/** `POST /kyc/liveness` (multipart): one still selfie, PNG/JPG ≤ 2 MB. */
export const livenessRequestSchema = z.object({ selfie: kycImage });

export type KycProfileRequest = z.infer<typeof kycProfileRequestSchema>;
export type NigeriaIdentityRequest = z.infer<typeof nigeriaIdentityRequestSchema>;
export type InternationalIdentityRequest = z.infer<typeof internationalIdentityRequestSchema>;
export type LivenessRequest = z.infer<typeof livenessRequestSchema>;

/** Identity and liveness responses are prose-only upstream; keep them loose. */
export const kycStepResponseSchema = z.looseObject({}).or(z.undefined());
