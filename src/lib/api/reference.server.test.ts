import { describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { API_BASE } from "@/mocks/handlers";
import { server } from "@/mocks/server";
import { getCategories, getCountries } from "./reference";

const cache = vi.hoisted(() => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock("next/cache", () => cache);

describe("'use cache' reference loaders (ADR-0005)", () => {
  it("loads categories with no token, cached forever under ref:categories", async () => {
    let auth: string | null = "unset";
    server.use(
      http.get(`${API_BASE}/categories`, ({ request }) => {
        auth = request.headers.get("authorization");
        return HttpResponse.json([{ id: "c1", name: "Savings", slug: "savings" }]);
      }),
    );
    await expect(getCategories()).resolves.toEqual([
      { id: "c1", name: "Savings", slug: "savings" },
    ]);
    expect(auth).toBeNull();
    expect(cache.cacheLife).toHaveBeenCalledWith("max");
    expect(cache.cacheTag).toHaveBeenCalledWith("ref:categories");
  });

  it("loads the real country list under ref:countries", async () => {
    const countries = await getCountries();
    expect(countries.map((c) => c.code)).toEqual(["NG", "GH", "KE", "ZA", "GB", "US"]);
    expect(cache.cacheTag).toHaveBeenCalledWith("ref:countries");
  });

  it("does not import the session module", async () => {
    const source = await import("node:fs").then((fs) =>
      fs.readFileSync(new URL("./reference.ts", import.meta.url), "utf8"),
    );
    expect(source).not.toMatch(/from\s+["'](@\/lib\/session|\.\/server-client)["']/);
    expect(source).not.toMatch(/\btoken\s*:/);
  });
});
