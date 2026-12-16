import "dotenv/config";
import { createApp } from "./app";
import config from "./config";
import logger from "./config/logger";
import prisma from "./config/prisma"; // <-- adjust path
import { startAutoClockOut } from "./utils/autoClockOut";
import { startNotificationDelivery, stopNotificationDelivery } from "./utils/notificationEvents";
import { startProfilePhotoCleanup } from "./jobs/profile-photo-cleanup";

const PORT = config.server.port;

// A process in an unknown state must not keep serving. Exit and let Docker restart it.
process.on("uncaughtException", (err) => {
  logger.fatal({ err }, "Uncaught Exception");
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  logger.fatal({ reason }, "Unhandled Promise Rejection");
  process.exit(1);
});

async function bootstrap() {
  const app = await createApp();
  const stopProfilePhotoCleanup = startProfilePhotoCleanup();

  const server = app.listen(PORT, () => {
    logger.info(`PeopleSync server running on port ${PORT}`);
    logger.info(`Environment: ${config.env}`);
    logger.info(`Health: http://localhost:${PORT}/health`);
    logger.info(`GraphQL: http://localhost:${PORT}/graphql`);
    startNotificationDelivery();
    startAutoClockOut();
  });

  server.on("error", (err: NodeJS.ErrnoException) => {
    if (err.code === "EADDRINUSE") {
      logger.fatal(`Port ${PORT} is already in use. Please free the port and restart.`);
    } else {
      logger.fatal({ err }, "Server error");
    }
    process.exit(1);
  });

  // Docker sends SIGTERM on deploy/rollback, then SIGKILL after 10s
  let shuttingDown = false;
  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info(`${signal} received, shutting down`);
    server.close(async () => {
      await Promise.all([stopNotificationDelivery(), stopProfilePhotoCleanup()]);
      await prisma.$disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 9_000).unref();
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

bootstrap().catch((err) => {
  logger.fatal({ err }, "Failed to start server");
  process.exit(1);
});
