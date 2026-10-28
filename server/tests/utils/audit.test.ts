import { describe, expect, it, vi } from "vitest";
import { writeAudit } from "../../src/utils/audit";

describe("writeAudit", () => {
  it("writes the entry with the actor id through the given client", async () => {
    const db = { auditLog: { create: vi.fn().mockResolvedValue({ id: "a1" }) } };

    const result = await writeAudit(db as never, "u1", {
      action: "department.create",
      entity: "Department",
      entityId: "d1",
      changes: { name: "Eng" },
    });

    expect(db.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorId: "u1",
        action: "department.create",
        entity: "Department",
        entityId: "d1",
        changes: { name: "Eng" },
      },
    });
    expect(result).toEqual({ id: "a1" });
  });

  it("omits optional fields when they are not supplied", async () => {
    const db = { auditLog: { create: vi.fn().mockResolvedValue({}) } };

    await writeAudit(db as never, "u2", { action: "x.y", entity: "X" });

    expect(db.auditLog.create).toHaveBeenCalledWith({ data: { actorId: "u2", action: "x.y", entity: "X" } });
  });

  it("lets a database failure propagate so the surrounding transaction rolls back", async () => {
    const db = { auditLog: { create: vi.fn().mockRejectedValue(new Error("db down")) } };

    await expect(writeAudit(db as never, "u1", { action: "a", entity: "B" })).rejects.toThrow("db down");
  });
});
