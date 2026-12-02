import { z } from "zod";
import { idSchema } from "@/lib/api/schema-helpers";

/**
 * Categories (public; shape confirmed live 2026-12-02): a bare array of
 * `{ id, name, slug }` in display order, with UUIDs stable across environments.
 */
export const categorySchema = z.looseObject({
  id: idSchema,
  name: z.string().min(1),
  slug: z.string().min(1),
});

export const categoriesSchema = z.array(categorySchema);

export type Category = z.infer<typeof categorySchema>;

/** Slugs observed live, in display order. Used for icons/colours; never for IDs. */
export const CATEGORY_SLUGS = [
  "emergency",
  "savings",
  "vacation",
  "investment",
  "rent-housing",
  "food-drinks",
  "family-support",
  "tax-compliance",
  "education",
  "utilities",
  "other",
] as const;

export type CategorySlug = (typeof CATEGORY_SLUGS)[number];

export function isKnownCategorySlug(slug: string): slug is CategorySlug {
  return (CATEGORY_SLUGS as readonly string[]).includes(slug);
}

/** Wallets, beneficiaries and rules may embed their category; tolerate partial objects. */
export const embeddedCategorySchema = z.looseObject({
  id: idSchema.optional(),
  name: z.string().optional(),
  slug: z.string().optional(),
});
