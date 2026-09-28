import type { Prisma } from "@prisma/client";

type AuditEntry = {
  action: string; // "department.create"
  entity: string; // "Department"
  entityId?: string;
  changes?: Prisma.InputJsonValue;
};

// Pass the transaction client so the audit row commits or rolls back with the change itself.
export function writeAudit(db: Prisma.TransactionClient, actorId: string, entry: AuditEntry) {
  return db.auditLog.create({ data: { actorId, ...entry } });
}