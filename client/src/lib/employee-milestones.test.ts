import { describe, expect, it } from "vitest";
import { getMilestoneOccurrence } from "./employee-milestones";

describe("dashboard milestone dates", () => {
  it("counts occurrences through the 15-day window across the new year", () => {
    expect(getMilestoneOccurrence(1, 12, "2026-12-28").daysUntil).toBe(15);
    expect(getMilestoneOccurrence(1, 13, "2026-12-28").daysUntil).toBe(16);
  });

  it("keeps today's events and rolls past dates to the next year", () => {
    expect(getMilestoneOccurrence(12, 28, "2026-12-28").daysUntil).toBe(0);
    expect(getMilestoneOccurrence(12, 27, "2026-12-28").daysUntil).toBe(364);
  });
});
