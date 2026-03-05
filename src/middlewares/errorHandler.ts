import { Request, Response, NextFunction } from "express";

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  console.error(err.stack);

  if (res.headersSent) {
    return;
  }

  res.status(500).json({
    error: "Internal server error",
    message: err.message || "Something went wrong",
  });
}
