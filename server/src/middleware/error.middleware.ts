import type { ErrorRequestHandler } from "express";
import config from "../config";

export interface HttpError extends Error {
  status?: number;
  statusCode?: number;
}

const errorHandler: ErrorRequestHandler = (err: HttpError, _req, res, _next) => {
  const statusCode = err.statusCode || err.status || 500;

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