import { NextFunction, Request, Response } from "express";
import { UserRole } from "@prisma/client";
import { prisma } from "../config/prisma";
import { AppError } from "../errors/AppError";
import { verifyAccessToken } from "../utils/tokens";


export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.access_token as string | undefined;
    if (!token) throw new AppError(401, "UNAUTHENTICATED", "Authentication required");
    const payload = verifyAccessToken(token);
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) throw new AppError(401, "UNAUTHENTICATED", "User no longer exists");
    if (user.status === "SUSPENDED") throw new AppError(403, "ACCOUNT_SUSPENDED", "Account is suspended");
    req.auth = { userId: user.id, role: user.role };
    next();
  } catch (error) {
    if (error instanceof AppError) next(error);
    else next(new AppError(401, "UNAUTHENTICATED", "Invalid or expired access token"));
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) return next(new AppError(401, "UNAUTHENTICATED", "Authentication required"));
    if (!roles.includes(req.auth.role)) {
      return next(new AppError(403, "FORBIDDEN", "You do not have permission to access this resource"));
    }
    next();
  };
}

export function requireVerifiedExpert(req: Request, _res: Response, next: NextFunction) {
  if (req.auth?.role !== "EXPERT") return next(new AppError(403, "FORBIDDEN", "Expert role required"));
  prisma.expertProfile.findUnique({ where: { userId: req.auth.userId } }).then((profile) => {
    if (!profile || profile.verificationStatus !== "VERIFIED") {
      next(new AppError(403, "EXPERT_NOT_VERIFIED", "Expert account verification is required"));
    } else next();
  }).catch(next);
}
