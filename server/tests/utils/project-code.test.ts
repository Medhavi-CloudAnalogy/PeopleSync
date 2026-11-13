import { describe, expect, it } from "vitest";
import { nextProjectCode } from "../../src/utils/project-code";

describe("nextProjectCode", () => {
  it("starts internal project codes at the seeded format", () => {
    expect(nextProjectCode([], null)).toBe("CA-IN-0001-PC01");
  });

  it("reserves the internal client number when other clients already exist", () => {
    expect(nextProjectCode([
      { code: "CA-CI-0239-PC01", clientName: "Arkham Solutions" },
    ], null)).toBe("CA-IN-0001-PC01");
  });

  it("increments the project number for an existing client", () => {
    expect(nextProjectCode([
      { code: "CA-CI-0239-PC01", clientName: "Arkham Solutions" },
    ], "Arkham Solutions")).toBe("CA-CI-0239-PC02");
  });

  it("derives a new client code and allocates the next client number", () => {
    expect(nextProjectCode([
      { code: "CA-CI-0239-PC01", clientName: "Arkham Solutions" },
    ], "Acme Consulting")).toBe("CA-AC-0240-PC01");
  });
});
