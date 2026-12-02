"use server";

import { revalidatePath } from "next/cache";

import {
  internationalIdentityRequestSchema,
  kycProfileRequestSchema,
  livenessRequestSchema,
  nigeriaIdentityRequestSchema,
} from "@/features/kyc/schemas";
import { createAction, type ActionResult } from "@/lib/api/action";
import { apiFetch } from "@/lib/api/http";
import { endpoints } from "@/lib/api/endpoints";

/**
 * KYC mutations (API-FINDINGS A7, A9, A10). Each step is one API call; on success the
 * KYC page re-reads `GET /kyc/status`, which decides the next step. Documents and the
 * selfie stay on the server side of this boundary: the browser posts them to the
 * Server Action, which forwards them as multipart (bodySizeLimit: 4mb).
 */

const KYC_PAGE = "/onboarding/kyc";

export type KycActionState = ActionResult<unknown> | null;

/** Step 1, `PUT /kyc/profile`: country (`countryCode`, confirmed live) and phone. */
const saveProfile = createAction(
  kycProfileRequestSchema,
  async (input, { token }) => {
    await apiFetch(endpoints.kyc.profile(), { method: "PUT", json: input, token });
    revalidatePath(KYC_PAGE);
  },
  { errorContext: "kycProfile" },
);

export async function saveKycProfileAction(
  _previous: KycActionState,
  formData: FormData,
): Promise<KycActionState> {
  return saveProfile(formData);
}

/** Step 2 (Nigeria), `POST /kyc/identity/nigeria`: BVN or NIN, checked with the provider. */
const verifyNigeria = createAction(nigeriaIdentityRequestSchema, async (input, { token }) => {
  await apiFetch(endpoints.kyc.nigeria(), { method: "POST", json: input, token });
  revalidatePath(KYC_PAGE);
});

export async function verifyNigeriaIdentityAction(
  _previous: KycActionState,
  formData: FormData,
): Promise<KycActionState> {
  return verifyNigeria(formData);
}

/** Step 2 (international), `POST /kyc/identity/international`: document images, multipart. */
const submitDocument = createAction(
  internationalIdentityRequestSchema,
  async ({ documentType, front, back }, { token }) => {
    const body = new FormData();
    body.set("documentType", documentType);
    body.set("front", front);
    if (back) body.set("back", back);
    await apiFetch(endpoints.kyc.international(), { method: "POST", formData: body, token });
    revalidatePath(KYC_PAGE);
  },
);

export async function submitInternationalIdentityAction(
  _previous: KycActionState,
  formData: FormData,
): Promise<KycActionState> {
  // An empty optional file input arrives as a 0-byte File; treat it as "not provided".
  const back = formData.get("back");
  if (back instanceof File && back.size === 0) formData.delete("back");
  return submitDocument(formData);
}

/** Step 3, `POST /kyc/liveness`: one still selfie; success approves KYC. */
const submitSelfie = createAction(livenessRequestSchema, async ({ selfie }, { token }) => {
  const body = new FormData();
  body.set("selfie", selfie);
  await apiFetch(endpoints.kyc.liveness(), { method: "POST", formData: body, token });
  revalidatePath(KYC_PAGE);
});

export async function submitLivenessAction(
  _previous: KycActionState,
  formData: FormData,
): Promise<KycActionState> {
  return submitSelfie(formData);
}
