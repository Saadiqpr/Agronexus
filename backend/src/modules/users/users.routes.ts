import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/prisma";
import { requireAuth } from "../../middleware/auth";

export const usersRouter = Router();

usersRouter.use(requireAuth);
usersRouter.get("/profile", async (req, res) => {
  const profile = await prisma.profile.findUnique({ where: { userId: req.auth!.userId } });
  res.json({ success: true, data: profile, message: "Profile retrieved" });
});

usersRouter.patch("/profile", async (req, res) => {
  const schema = z.object({
    fullName: z.string().trim().min(2).max(100).optional(),
    phone: z.string().trim().max(20).nullable().optional(),
    city: z.string().trim().max(80).nullable().optional(),
    province: z.string().trim().max(80).nullable().optional(),
    address: z.string().trim().max(255).nullable().optional(),
  });
  const input = schema.parse(req.body);
  const profile = await prisma.profile.update({
    where: { userId: req.auth!.userId },
    data: input,
  });
  res.json({ success: true, data: profile, message: "Profile updated" });
});
