import { afterEach, describe, expect, it, vi } from "vitest";

async function loadEnv(vars: Record<string, string | undefined>) {
  vi.resetModules();
  for (const [key, value] of Object.entries(vars)) vi.stubEnv(key, value);
  return (await import("./env")).env;
}

describe("server env", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("falls back to the sandbox API and safe defaults", async () => {
    const env = await loadEnv({
      PAYSPLIT_API_BASE_URL: undefined,
      ENABLE_SIMULATE_CREDIT: undefined,
    });
    expect(env.PAYSPLIT_API_BASE_URL).toMatch(/^https:\/\/.+\/api\/v1$/);
    expect(env.SESSION_COOKIE_NAME).toBe("ps_session");
    expect(env.ENABLE_SIMULATE_CREDIT).toBe(false);
  });

  it("strips trailing slashes from the API base URL", async () => {
    const env = await loadEnv({ PAYSPLIT_API_BASE_URL: "https://api.example.com/v1///" });
    expect(env.PAYSPLIT_API_BASE_URL).toBe("https://api.example.com/v1");
  });

  it("rejects an invalid API base URL", async () => {
    await expect(loadEnv({ PAYSPLIT_API_BASE_URL: "not-a-url" })).rejects.toThrow(
      /Invalid server environment/,
    );
  });
});
