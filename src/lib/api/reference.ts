import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { categoriesSchema, type Category } from "@/features/categories/schemas";
import { categoryTags } from "@/features/categories/keys";
import { countriesSchema, type Country } from "@/features/kyc/schemas";
import { kycTags } from "@/features/kyc/keys";
import { endpoints } from "./endpoints";
import { apiFetch } from "./http";

/**
 * Shared reference data in the cross-user `'use cache'` (ADR-0005 §1).
 *
 * Hard rule: these endpoints are **public** and are called **without a token**. This
 * module must not import `@/lib/session` (ESLint enforces it) or `server-client.ts`;
 * it uses the token-agnostic `http.ts`. A new deploy, or `updateTag`/`revalidateTag` on
 * the `ref:*` tag, refreshes them. Countries and categories are rate limited to 30/min
 * upstream (A26), which is why they are cached here.
 */

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("max");
  cacheTag(categoryTags.all);
  return apiFetch(endpoints.categories.list(), { schema: categoriesSchema });
}

export async function getCountries(): Promise<Country[]> {
  "use cache";
  cacheLife("max");
  cacheTag(kycTags.countries);
  return apiFetch(endpoints.kyc.countries(), { schema: countriesSchema });
}
