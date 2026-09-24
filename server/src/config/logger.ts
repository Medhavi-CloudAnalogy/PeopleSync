import pino from "pino";
import config from "./index";

const logger = pino({
    level: config.env === "production" ? "info" : "debug",
    redact: ["req.headers.authorization", "req.headers.cookie"],
    ...(config.env === "development" && {
        transport: { target: "pino-pretty", options: { colorize: true } },
    }),
});

export default logger;