require("dotenv").config();

const app = require("./app");
const config = require("./config");

const PORT = config.port || 4000;


process.on("uncaughtException", (err) => {
    console.error("[FATAL] Uncaught Exception:", err.message);
    console.error(err.stack);
});

process.on("unhandledRejection", (reason) => {
    console.error("[FATAL] Unhandled Promise Rejection:", reason);
});

const server = app.listen(PORT, () => {
    console.log(`HRMS server running on port ${PORT}`);
    console.log(`Environment: ${config.env}`);
    console.log(`Health: http://localhost:${PORT}/health`);
});

server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
        console.error(
            `[FATAL] Port ${PORT} is already in use. Please free the port and restart.`
        );
    } else {
        console.error("[FATAL] Server error:", err.message);
    }
});

module.exports = server;