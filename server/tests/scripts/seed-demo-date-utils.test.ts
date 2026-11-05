import { describe, expect, it } from "vitest";
import { demoWorkflowDates, requireDemoSeedPassword } from "../../scripts/seed-demo-utils";

const day = (value: string) => new Date(`${value}T00:00:00.000Z`);

describe("demoWorkflowDates", () => {
  it("places leave requests on consecutive weekdays and regularization in the past", () => {
    const dates = demoWorkflowDates(day("2026-11-06"));

    expect(dates.leaveFrom).toEqual(day("2026-11-09"));
    expect(dates.leaveTo).toEqual(day("2026-11-10"));
    expect(dates.regularizationDate).toEqual(day("2026-11-05"));
  });

  describe("requireDemoSeedPassword", () => {
    it("fails with the command to run when the password is missing", () => {
      expect(() => requireDemoSeedPassword(undefined)).toThrow(
        'Set the password first: $env:SEED_PASSWORD="your-demo-password"; npm run seed:demo',
      );
      expect(() => requireDemoSeedPassword("  ")).toThrow();
    });

    it("returns the configured password unchanged", () => {
      expect(requireDemoSeedPassword("demo-password")).toBe("demo-password");
    });
  });

  it("skips the weekend when today is Sunday", () => {
    const dates = demoWorkflowDates(day("2026-11-08"));

    expect(dates.leaveFrom).toEqual(day("2026-11-09"));
    expect(dates.leaveTo).toEqual(day("2026-11-10"));
    expect(dates.regularizationDate).toEqual(day("2026-11-06"));
  });
});
