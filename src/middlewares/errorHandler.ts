import { Request, Response, NextFunction } from "express";
import { logger } from "../utils/logger";

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  logger.error("Unhandled error", { message: err.message, stack: err.stack });

  if (res.headersSent) {
    return;
  }

  res.status(500).json({
    error: "Internal server error",
    message: err.message || "Something went wrong",
  });
}
