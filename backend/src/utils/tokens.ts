import jwt, { JwtPayload } from "jsonwebtoken";
import crypto from "crypto";
import { env } from "../config/env";
import { UserRole } from "@prisma/client";

export interface AccessPayload extends JwtPayload {
  sub: string;
  role: UserRole;
}

export function signAccessToken(userId: string, role: UserRole) {
  return jwt.sign({ role }, env.JWT_ACCESS_SECRET, { subject: userId, expiresIn: "15m" });
}

export function signRefreshToken() {
  return crypto.randomBytes(48).toString("base64url");
}

export function hashRefreshToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function verifyAccessToken(token: string): AccessPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessPayload;
}
