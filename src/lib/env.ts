import "server-only";
import { z } from "zod";

/**
 * Server-only environment, validated once at module load.
 * Nothing here is exposed to the browser (ADR-0003, ADR-0011).
 */
const EnvSchema = z.object({
  PAYSPLIT_API_BASE_URL: z
    .url()
    .default("https://paysplit-be-dev-14573850302.europe-west1.run.app/api/v1")
    .transform((url) => url.replace(/\/+$/, "")),
  SESSION_COOKIE_NAME: z.string().min(1).default("ps_session"),
  ENABLE_SIMULATE_CREDIT: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  /** "Contact support" on Profile & Settings: a `mailto:` or https URL. Hidden when unset. */
  SUPPORT_URL: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z
      .string()
      .regex(/^(mailto:|https:\/\/)\S+$/, "Use a mailto: or https:// URL")
      .optional(),
  ),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

export type Env = z.infer<typeof EnvSchema>;

function parseEnv(): Env {
  const result = EnvSchema.safeParse(process.env);
  if (!result.success) {
    throw new Error(`Invalid server environment:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

export const env: Env = parseEnv();
