import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../../config/prisma";
import { AppError } from "../../errors/AppError";
import { hashRefreshToken, signAccessToken, signRefreshToken } from "../../utils/tokens";
import { UserRole } from "@prisma/client";

export const registerSchema = z.object({
  email: z.string().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(10).regex(/[A-Z]/).regex(/[a-z]/).regex(/[0-9]/),
  fullName: z.string().trim().min(2).max(100),
  role: z.enum(["FARMER", "BUYER", "EXPERT"]),
  phone: z.string().trim().max(20).optional(),
  city: z.string().trim().max(80).optional(),
  specialization: z.string().trim().max(120).optional(),
});

export const loginSchema = z.object({
  email: z.string().email().transform((value) => value.toLowerCase()),
  password: z.string().min(1),
});

export async function register(input: z.infer<typeof registerSchema>) {
  if (await prisma.user.findUnique({ where: { email: input.email } })) {
    throw new AppError(409, "EMAIL_EXISTS", "An account with this email already exists");
  }
  const passwordHash = await bcrypt.hash(input.password, 12);
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: input.email,
        passwordHash,
        role: input.role as UserRole,
        status: "ACTIVE",
        profile: { create: { fullName: input.fullName, phone: input.phone, city: input.city } },
        ...(input.role === "EXPERT"
          ? { expertProfile: { create: { specialization: input.specialization || "Agricultural Expert" } } }
          : {}),
      },
    });
    return user;
  });
}

export async function login(input: z.infer<typeof loginSchema>) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Email or password is incorrect");
  }
  if (user.status === "SUSPENDED") {
    throw new AppError(403, "ACCOUNT_SUSPENDED", "Account is suspended");
  }
  if (user.status === "PENDING") {
    throw new AppError(403, "ACCOUNT_PENDING", "Account approval is pending");
  }

  const refreshToken = signRefreshToken();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await prisma.refreshSession.create({
    data: { userId: user.id, tokenHash: hashRefreshToken(refreshToken), expiresAt },
  });
  return {
    user: { id: user.id, email: user.email, role: user.role, status: user.status },
    accessToken: signAccessToken(user.id, user.role),
    refreshToken,
  };
}

export async function refresh(rawToken: string) {
  const tokenHash = hashRefreshToken(rawToken);
  const session = await prisma.refreshSession.findUnique({ where: { tokenHash } });
  if (!session || session.revokedAt || session.expiresAt <= new Date()) {
    throw new AppError(401, "INVALID_REFRESH_TOKEN", "Refresh session is invalid or expired");
  }
  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user || user.status === "SUSPENDED") {
    throw new AppError(403, "ACCOUNT_SUSPENDED", "Account is suspended");
  }

  await prisma.refreshSession.update({
    where: { id: session.id },
    data: { revokedAt: new Date() },
  });
  const refreshToken = signRefreshToken();
  await prisma.refreshSession.create({
    data: {
      userId: user.id,
      tokenHash: hashRefreshToken(refreshToken),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });
  return {
    user: { id: user.id, email: user.email, role: user.role, status: user.status },
    accessToken: signAccessToken(user.id, user.role),
    refreshToken,
  };
}

export async function revokeRefreshSession(rawToken: string) {
  await prisma.refreshSession.updateMany({
    where: { tokenHash: hashRefreshToken(rawToken), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
