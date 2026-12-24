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

usersRouter.get("/expert-profile", async (req, res) => {
  if (req.auth!.role !== "EXPERT") return res.status(403).json({ success:false,error:{code:"FORBIDDEN",message:"Expert role required"} });
  const expertProfile=await prisma.expertProfile.findUnique({where:{userId:req.auth!.userId}});
  res.json({success:true,data:expertProfile,message:"Expert profile retrieved"});
});

usersRouter.patch("/expert-profile", async (req, res) => {
  if (req.auth!.role !== "EXPERT") return res.status(403).json({ success:false,error:{code:"FORBIDDEN",message:"Expert role required"} });
  const schema=z.object({specialization:z.string().trim().min(2).max(120).optional(),experienceYears:z.coerce.number().int().min(0).max(60).optional(),qualifications:z.string().trim().max(500).optional(),biography:z.string().trim().max(3000).optional(),city:z.string().trim().max(80).optional(),availability:z.string().trim().max(160).optional()});
  const input=schema.parse(req.body);
  const expertProfile=await prisma.expertProfile.update({where:{userId:req.auth!.userId},data:input});
  res.json({success:true,data:expertProfile,message:"Expert profile updated"});
});
