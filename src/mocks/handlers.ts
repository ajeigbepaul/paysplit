import { http, HttpResponse } from "msw/http";

/**
 * Default MSW handlers for the upstream PaySplit API.
 * Fixtures recorded from the sandbox are added in Phase 2 (ADR-0006).
 */
export const API_BASE = "https://paysplit-be-dev-14573850302.europe-west1.run.app/api/v1";

export const handlers = [http.get(`${API_BASE}/health`, () => HttpResponse.json({ status: "ok" }))];
