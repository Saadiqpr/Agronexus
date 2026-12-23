import { Request, Response } from "express";
import { env } from "../../config/env";
import { prisma } from "../../config/prisma";
import { login, loginSchema, refresh, register, registerSchema, revokeRefreshSession } from "./auth.service";

function cookieOptions() {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: env.NODE_ENV === "production" ? ("strict" as const) : ("lax" as const),
    path: "/",
  };
}

export async function registerHandler(req: Request, res: Response) {
  const input = registerSchema.parse(req.body);
  const user = await register(input);
  res.status(201).json({
    success: true,
    data: { id: user.id, email: user.email, role: user.role, status: user.status },
    message: "Registration successful",
  });
}

export async function loginHandler(req: Request, res: Response) {
  const input = loginSchema.parse(req.body);
  const result = await login(input);
  res.cookie("access_token", result.accessToken, { ...cookieOptions(), maxAge: 15 * 60 * 1000 });
  res.cookie("refresh_token", result.refreshToken, { ...cookieOptions(), maxAge: 7 * 24 * 60 * 60 * 1000 });
  res.json({ success: true, data: { user: result.user }, message: "Login successful" });
}

export async function refreshHandler(req: Request, res: Response) {
  const token = req.cookies?.refresh_token as string | undefined;
  if (!token) return res.status(401).json({ success: false, error: { code: "NO_REFRESH_TOKEN", message: "Refresh token required" } });
  const result = await refresh(token);
  res.cookie("access_token", result.accessToken, { ...cookieOptions(), maxAge: 15 * 60 * 1000 });
  res.cookie("refresh_token", result.refreshToken, { ...cookieOptions(), maxAge: 7 * 24 * 60 * 60 * 1000 });
  res.json({ success: true, data: { user: result.user }, message: "Session refreshed" });
}

export async function logoutHandler(req: Request, res: Response) {
  const token = req.cookies?.refresh_token as string | undefined;
  if (token) await revokeRefreshSession(token);
  res.clearCookie("access_token", cookieOptions());
  res.clearCookie("refresh_token", cookieOptions());
  res.json({ success: true, data: {}, message: "Logout successful" });
}

export async function meHandler(req: Request, res: Response) {
  const user = await prisma.user.findUnique({
    where: { id: req.auth!.userId },
    select: { id: true, email: true, role: true, status: true, profile: true, expertProfile: true },
  });
  res.json({ success: true, data: user, message: "Current user retrieved" });
}

