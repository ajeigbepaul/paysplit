import { afterAll, afterEach, beforeAll } from "vitest";
import { server } from "@/mocks/server";

// jest-dom matchers only make sense with a DOM.
if (typeof window !== "undefined") {
  await import("@testing-library/jest-dom/vitest");
  const { cleanup } = await import("@testing-library/react");
  afterEach(() => cleanup());
}

// Every test talks to MSW, never to the real sandbox (ADR-0009).
// MSW v3 renamed `onUnhandledRequest` to `onUnhandledFrame`.
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
