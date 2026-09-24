import type { ErrorRequestHandler } from "express";
import config from "../config";
import logger from "../config/logger";

export interface HttpError extends Error {
  status?: number;
  statusCode?: number;
}

const errorHandler: ErrorRequestHandler = (err: HttpError, req, res, _next) => {
  const statusCode = err.statusCode || err.status || 500;

  // 4xx are client mistakes (warn), 5xx are server faults (error)
  const logFn = statusCode >= 500 ? logger.error : logger.warn;
  logFn.call(logger, { err, method: req.method, path: req.path, statusCode }, "Request failed");

  const response: { success: boolean; message: string; stack?: string } = {
    success: false,
    message: err.message || "Internal Server Error",
  };

  // Include stack only in development
  if (config.env === "development") {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

export default errorHandler;