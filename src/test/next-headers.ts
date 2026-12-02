/**
 * In-memory stand-in for `next/headers` in server tests:
 *
 * ```ts
 * vi.mock("next/headers", () => import("@/test/next-headers"));
 * resetCookies({ ps_session: "token" });
 * ```
 *
 * `readOnly: true` mimics a Server Component render, where Next forbids setting cookies.
 */

export type CookieSet = { name: string; value: string; options: Record<string, unknown> };

type Jar = { values: Map<string, string>; sets: CookieSet[]; readOnly: boolean };

let jar: Jar = { values: new Map(), sets: [], readOnly: false };

export function resetCookies(
  initial: Record<string, string> = {},
  options: { readOnly?: boolean } = {},
) {
  jar = { values: new Map(Object.entries(initial)), sets: [], readOnly: options.readOnly ?? false };
}

/** Every `cookies().set(...)` call so far, in order. */
export function cookieSets(): CookieSet[] {
  return jar.sets;
}

export function cookieValue(name: string): string | undefined {
  return jar.values.get(name);
}

function assertWritable() {
  if (jar.readOnly) {
    throw new Error("Cookies can only be modified in a Server Action or Route Handler.");
  }
}

const store = {
  get(name: string) {
    const value = jar.values.get(name);
    return value === undefined ? undefined : { name, value };
  },
  getAll() {
    return [...jar.values].map(([name, value]) => ({ name, value }));
  },
  has(name: string) {
    return jar.values.has(name);
  },
  set(name: string, value: string, options: Record<string, unknown> = {}) {
    assertWritable();
    jar.sets.push({ name, value, options });
    if (options.maxAge === 0) jar.values.delete(name);
    else jar.values.set(name, value);
  },
  delete(name: string) {
    assertWritable();
    jar.values.delete(name);
  },
};

export async function cookies() {
  return store;
}

export async function headers() {
  return new Headers();
}
