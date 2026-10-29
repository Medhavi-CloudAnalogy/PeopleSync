import prisma from "../config/prisma";
import { deleteNotificationsOlderThan90Days } from "../utils/notifications";

async function main() {
  try {
    const deleted = await deleteNotificationsOlderThan90Days(prisma);
    console.info(`Deleted ${deleted} notifications older than 90 days.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Notification cleanup failed.", error);
  process.exitCode = 1;
});
