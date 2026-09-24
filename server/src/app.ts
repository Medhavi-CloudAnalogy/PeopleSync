import express from "express";
import cors from "cors";
import "./config/firebase";
import config from "./config";
import routes from "./routes";
import errorHandler, { HttpError } from "./middleware/error.middleware";

const app = express();

app.use(
  cors({
    origin: config.env === "development" ? true : config.server.clientUrl || false,
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "PeopleSync server is running",
  });
});

app.use("/api", routes);

app.use((_req, _res, next) => {
  const error: HttpError = new Error("Route not found");
  error.status = 404;
  next(error);
});

app.use(errorHandler);

export default app;