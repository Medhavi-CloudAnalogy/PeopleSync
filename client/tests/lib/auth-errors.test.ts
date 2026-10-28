import { describe, expect, it } from "vitest";
import { authErrorMessage } from "@/lib/auth-errors";

describe("authErrorMessage", () => {
  it.each([undefined, null, "boom", 42, {}, { code: 123 }])("falls back for non-firebase error %j", (err) => {
    expect(authErrorMessage(err)).toBe("Something went wrong. Please try again.");
  });

  it.each(["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found"])(
    "gives one generic message for %s so accounts can't be enumerated",
    (code) => {
      expect(authErrorMessage({ code })).toBe("Invalid email or password.");
    },
  );

  it.each([
    ["auth/too-many-requests", /too many attempts/i],
    ["auth/network-request-failed", /network error/i],
    ["auth/invalid-phone-number", /valid phone number/i],
    ["auth/invalid-verification-code", /incorrect/i],
    ["auth/code-expired", /expired/i],
    ["auth/captcha-check-failed", /recaptcha/i],
    ["auth/quota-exceeded", /quota/i],
    ["auth/operation-not-allowed", /not enabled/i],
  ])("maps %s", (code, pattern) => {
    expect(authErrorMessage({ code })).toMatch(pattern);
  });

  it("shows nothing when the user closes the popup", () => {
    expect(authErrorMessage({ code: "auth/popup-closed-by-user" })).toBe("");
    expect(authErrorMessage({ code: "auth/cancelled-popup-request" })).toBe("");
  });

  it("includes the code for unknown firebase errors", () => {
    expect(authErrorMessage({ code: "auth/something-new" })).toContain("auth/something-new");
  });
});
