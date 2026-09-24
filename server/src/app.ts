import express from "express";
import cors from "cors";
import { expressMiddleware } from "@as-integrations/express5";
import "./config/firebase";
import config from "./config";
import routes from "./routes";
import errorHandler, { HttpError } from "./middleware/error.middleware";
import { createApolloServer } from "./graphql";
import { createContext } from "./graphql/context";
import pinoHttp from "pino-http";
import logger from "./config/logger";

export async function createApp() {
    const app = express();

    app.use(
        cors({
            origin: config.env === "development" ? true : config.server.clientUrl || false,
            credentials: true,
        })
    );
    app.use(pinoHttp({ logger }));
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));

    app.get("/health", (_req, res) => {
        res.status(200).json({
            success: true,
            message: "PeopleSync server is running",
        });
    });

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