import "dotenv/config";
import { createApp } from "./app";
import config from "./config";
import logger from "./config/logger";

const PORT = config.server.port;

process.on("uncaughtException", (err) => {
  logger.error({ err }, "[FATAL] Uncaught Exception");
});

process.on("unhandledRejection", (reason) => {
  logger.error({ reason }, "[FATAL] Unhandled Promise Rejection");
});

async function bootstrap() {
  const app = await createApp();

  const server = app.listen(PORT, () => {
    logger.info(`PeopleSync server running on port ${PORT}`);
    logger.info(`Environment: ${config.env}`);
    logger.info(`Health: http://localhost:${PORT}/health`);
    logger.info(`GraphQL: http://localhost:${PORT}/graphql`);
  });

  server.on("error", (err: NodeJS.ErrnoException) => {
    if (err.code === "EADDRINUSE") {
      logger.error(`[FATAL] Port ${PORT} is already in use. Please free the port and restart.`);
    } else {
      logger.error({ err }, "[FATAL] Server error");
    }
  });
}

bootstrap().catch((err) => {
  logger.error({ err }, "[FATAL] Failed to start server");
  process.exit(1);
});