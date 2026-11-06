import { Prisma, type NotificationType } from "@prisma/client";

type NotificationInput = {
  recipientIds: string[];
  actorEmployeeId: string | null;
  type: NotificationType;
  title: string;
  body: string;
  entity: string;
  entityId: string;
  link: string;
};

type NotificationDb = Pick<Prisma.TransactionClient, "employee" | "notification">;
type NotificationTransaction = NotificationDb & Pick<Prisma.TransactionClient, "$queryRaw">;

export function uniqueNotificationRecipients(recipientIds: string[], actorEmployeeId: string | null) {
  return [...new Set(recipientIds)].filter((id) => id !== actorEmployeeId);
}

export async function notify(tx: NotificationTransaction, input: NotificationInput) {
  const recipientIds = uniqueNotificationRecipients(input.recipientIds, input.actorEmployeeId);
  if (!recipientIds.length) return 0;

  const result = await tx.notification.createMany({
    data: recipientIds.map((recipientId) => ({
      recipientId,
      type: input.type,
      title: input.title,
      body: input.body,
      entity: input.entity,
      entityId: input.entityId,
      link: input.link,
    })),
  });
  await publishNotificationRefresh(tx, recipientIds);
  return result.count;
}

export async function publishNotificationRefresh(
  tx: Pick<Prisma.TransactionClient, "$queryRaw">,
  recipientIds: string[],
) {
  const recipients = [...new Set(recipientIds)];
  if (!recipients.length) return;
  await tx.$queryRaw<number>(
    Prisma.sql`WITH notified AS MATERIALIZED (
      SELECT pg_notify('peoplesync_notifications', recipient_id) AS result
      FROM unnest(ARRAY[${Prisma.join(recipients)}]::text[]) AS recipients(recipient_id)
    )
    SELECT count(result)::int FROM notified`,
  );
}

export async function managerOf(db: NotificationDb, employeeId: string): Promise<string | null> {
  const employee = await db.employee.findUnique({
    where: { id: employeeId },
    select: {
      manager: {
        select: {
          id: true,
          status: true,
          user: { select: { isActive: true } },
        },
      },
    },
  });
  const manager = employee?.manager;
  return manager?.status === "ACTIVE" && manager.user.isActive ? manager.id : null;
}

export async function hrRecipients(db: NotificationDb) {
  const employees = await db.employee.findMany({
    where: {
      status: "ACTIVE",
      user: { isActive: true, role: { in: ["SUPER_ADMIN", "ADMIN", "HR"] } },
    },
    select: { id: true },
  });
  return employees.map(({ id }) => id);
}

export async function submissionRecipients(db: NotificationDb, employeeId: string) {
  const managerId = await managerOf(db, employeeId);
  return managerId ? [managerId] : hrRecipients(db);
}

export async function reviewerNotificationRecipients(db: NotificationDb, employeeId: string) {
  const employee = await db.employee.findUnique({
    where: { id: employeeId },
    select: { manager: { select: { id: true, status: true, user: { select: { isActive: true, role: true } } } } },
  });
  const manager = employee?.manager;
  return manager?.status === "ACTIVE" && manager.user.isActive &&
    ["SUPER_ADMIN", "ADMIN", "HR", "MANAGER"].includes(manager.user.role)
    ? [manager.id]
    : hrRecipients(db);
}

export async function deleteNotificationsOlderThan90Days(
  db: Pick<Prisma.TransactionClient, "notification">,
  now = new Date(),
) {
  const cutoff = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
  const result = await db.notification.deleteMany({ where: { createdAt: { lt: cutoff } } });
  return result.count;
}
