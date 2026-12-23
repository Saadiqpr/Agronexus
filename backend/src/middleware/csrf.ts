import { NextFunction, Request, Response } from "express";
import { env } from "../config/env";
import { AppError } from "../errors/AppError";

export function csrfProtection(req: Request, _res: Response, next: NextFunction) {
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) return next();
  const origin = req.headers.origin;
  if (env.NODE_ENV === "production" && origin !== env.FRONTEND_URL) {
    return next(new AppError(403, "CSRF_ERROR", "Request origin is not allowed"));
  }
  if (env.NODE_ENV !== "production") return next();
  const secret = req.headers["x-csrf-token"];
  if (secret !== process.env.CSRF_TOKEN) return next(new AppError(403, "CSRF_ERROR", "Invalid CSRF token"));
  next();
}
