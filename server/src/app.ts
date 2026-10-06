import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { randomUUID } from "node:crypto";
import { expressMiddleware } from "@as-integrations/express5";
import "./config/firebase";
import config from "./config";
import routes from "./routes";
import errorHandler, { HttpError } from "./middleware/error.middleware";
import { createApolloServer } from "./graphql";
import { createContext } from "./graphql/context";
import pinoHttp from "pino-http";
import logger from "./config/logger";
import prisma from "./config/prisma"; // <-- adjust to your Prisma client path

const isProd = config.env === "production";

const apiLimiter = rateLimit({
    windowMs: 60_000,
    limit: 300,
    standardHeaders: "draft-7",
    legacyHeaders: false,
});

export async function createApp() {
    const app = express();

    // Cloudflare -> Traefik -> app = 2 hops. Without this, every user shares one IP for rate limiting.
    app.set("trust proxy", isProd ? config.server.trustProxyHops : false);

    app.use(
        pinoHttp({
            logger,
            genReqId: (req, res) => {
                const incoming = req.headers["x-request-id"];
                const id =
                    typeof incoming === "string" && /^[\w-]{8,64}$/.test(incoming)
                        ? incoming
                        : randomUUID();
                res.setHeader("x-request-id", id);
                return id;
            },
            // keep health checks out of the logs (Traefik/Docker hit them constantly)
            autoLogging: { ignore: (req) => req.url === "/health" || req.url === "/ready" },
        })
    );

    // CSP only in prod so Apollo Sandbox keeps working in dev
    app.use(helmet({ contentSecurityPolicy: isProd }));

    app.use(
        cors({
            origin: config.env === "development" ? true : config.server.clientUrl || false,
            credentials: true,
        })
    );

    // Health routes sit BEFORE the limiter so probes are never throttled
    app.get("/health", (_req, res) => {
        res.status(200).json({ success: true, message: "PeopleSync server is running" });
    });

    app.get("/ready", async (req, res) => {
    try {
        await prisma.$queryRaw`SELECT 1`;
        res.status(200).json({ success: true, message: "ready" });
    } catch (err) {
        req.log.error({ err }, "readiness check failed");
        res.status(503).json({ success: false, message: "database unavailable" });
    }
});

    app.use(apiLimiter);
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));

    const apolloServer = createApolloServer();
    await apolloServer.start();

    app.use("/graphql", expressMiddleware(apolloServer, { context: createContext }));

    app.use("/api", routes);

    app.use((_req, _res, next) => {
        const error: HttpError = new Error("Route not found");
        error.status = 404;
        next(error);
    });

    app.use(errorHandler);

    return app;
}