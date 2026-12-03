import { describe, expect, it } from "vitest";

import { notificationHref, notificationKind, notificationTime } from "./view";

describe("notification view helpers", () => {
  it("groups the API's types", () => {
    expect(notificationKind("salary_received")).toBe("salary");
    expect(notificationKind("split_completed")).toBe("split");
    expect(notificationKind("transfer_failed")).toBe("transfer");
    expect(notificationKind("kyc_approved")).toBe("account");
    expect(notificationKind("salary_account_issued")).toBe("account");
    expect(notificationKind("setup_completed")).toBe("account");
    expect(notificationKind(undefined)).toBe("other");
  });

  it("links to the transaction when there is one, else to the kind's page", () => {
    expect(notificationHref({ type: "salary_received", data: { transactionId: "tx-1" } })).toBe(
      "/transactions?tx=tx-1",
    );
    expect(notificationHref({ type: "split_completed", data: { splitRunId: "r" } })).toBe(
      "/transactions",
    );
    expect(notificationHref({ type: "setup_completed", data: null })).toBe("/split-rules");
    expect(notificationHref({ type: "kyc_approved", data: null })).toBe("/settings");
    expect(notificationHref({ type: "promo", data: null })).toBeNull();
  });

  it("labels times relative to now, then as a date after a week", () => {
    const now = new Date("2026-12-03T12:00:00Z");
    expect(notificationTime("2026-12-03T11:59:30Z", now)).toBe("Just now");
    expect(notificationTime("2026-12-03T11:55:00Z", now)).toMatch(/^5 minutes ago$/);
    expect(notificationTime("2026-12-01T12:00:00Z", now)).toMatch(/^2 days ago$/);
    expect(notificationTime("2026-11-01T12:00:00Z", now)).toBe("Nov 1, 2026");
    expect(notificationTime(undefined, now)).toBeNull();
  });
});
