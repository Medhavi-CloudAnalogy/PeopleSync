import "dotenv/config";
import { createApp } from "./app";
import config from "./config";

const PORT = config.server.port;

process.on("uncaughtException", (err) => {
  console.error("[FATAL] Uncaught Exception:", err.message);
  console.error(err.stack);
});

process.on("unhandledRejection", (reason) => {
  console.error("[FATAL] Unhandled Promise Rejection:", reason);
});

async function bootstrap() {
  const app = await createApp();

  const server = app.listen(PORT, () => {
    console.log(`HRMS server running on port ${PORT}`);
    console.log(`Environment: ${config.env}`);
    console.log(`Health: http://localhost:${PORT}/health`);
    console.log(`GraphQL: http://localhost:${PORT}/graphql`);
  });

  server.on("error", (err: NodeJS.ErrnoException) => {
    if (err.code === "EADDRINUSE") {
      console.error(`[FATAL] Port ${PORT} is already in use. Please free the port and restart.`);
    } else {
      console.error("[FATAL] Server error:", err.message);
    }
  });
}

bootstrap().catch((err) => {
  console.error("[FATAL] Failed to start server:", err);
  process.exit(1);
});