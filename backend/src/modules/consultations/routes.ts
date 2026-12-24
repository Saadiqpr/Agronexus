import { Router } from "express";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { prisma } from "../../config/prisma";
import { requireAuth, requireRole, requireVerifiedExpert } from "../../middleware/auth";
import { AppError } from "../../errors/AppError";

export const consultationsRouter = Router();
const uploadDir = path.resolve(process.cwd(), "uploads");
fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({ dest: uploadDir, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (_req,file,cb)=>cb(null,["image/jpeg","image/png","image/webp"].includes(file.mimetype)) });

consultationsRouter.get("/experts", async (_req, res) => {
  const experts = await prisma.expertProfile.findMany({ where: { verificationStatus: "VERIFIED" }, include: { user: { select: { id: true, role: true, status: true, profile: { select: { fullName: true, city: true } } } } }, orderBy: { createdAt: "desc" } });
  res.json({ success: true, data: experts, message: "Verified experts retrieved" });
});

consultationsRouter.use(requireAuth);
consultationsRouter.post("/request", requireRole("FARMER"), upload.single("image"), async (req, res) => {
  const input = z.object({ expertId: z.string().min(1), subject: z.string().trim().min(3).max(160), description: z.string().trim().min(10).max(5000), cropName: z.string().trim().max(100).optional(), diseaseReportId: z.string().optional(), scheduledAt: z.coerce.date() }).parse(req.body);
  if (input.scheduledAt <= new Date()) throw new AppError(400, "INVALID_APPOINTMENT", "Appointment date must be in the future");
  const expert = await prisma.expertProfile.findUnique({ where: { userId: input.expertId } });
  if (!expert || expert.verificationStatus !== "VERIFIED") throw new AppError(404, "EXPERT_NOT_FOUND", "Verified expert not found");
  const conflict = await prisma.consultation.findFirst({ where: { expertId: expert.userId, scheduledAt: input.scheduledAt, status: { in: ["PENDING","ACCEPTED"] } } });
  if (conflict) throw new AppError(409, "APPOINTMENT_CONFLICT", "Expert already has an appointment at this time");
  const profile = await prisma.profile.findUnique({ where: { userId: req.auth!.userId } });
  let imageUrl: string | undefined;
  if (req.file) { const ext = path.extname(req.file.originalname).toLowerCase(); const filename = `${crypto.randomUUID()}${[".jpg",".jpeg",".png",".webp"].includes(ext)?ext:".jpg"}`; fs.renameSync(req.file.path,path.join(uploadDir,filename)); imageUrl=`/uploads/${filename}`; }
  if (input.diseaseReportId) {
    const report = await prisma.diseaseReport.findUnique({ where: { id: input.diseaseReportId } });
    if (!report || report.userId !== req.auth!.userId) throw new AppError(404, "REPORT_NOT_FOUND", "Disease report not found");
  }
  const consultation = await prisma.consultation.create({ data: { expertId: expert.userId, farmerId: req.auth!.userId, farmerName: profile?.fullName || "Farmer", farmerContact: profile?.phone || "", topic: input.subject, subject: input.subject, description: input.description, cropName: input.cropName, diseaseReportId: input.diseaseReportId, imageUrl, status: "PENDING", scheduledAt: input.scheduledAt } });
  await prisma.notification.create({ data: { userId: expert.userId, type: "CONSULTATION", title: "New consultation request", message: `${consultation.subject} consultation requested` } });
  res.status(201).json({ success: true, data: consultation, message: "Consultation requested" });
});

consultationsRouter.get("/", async (req, res) => {
  const role = req.auth!.role;
  if (role === "FARMER") {
    const items = await prisma.consultation.findMany({ where: { farmerId: req.auth!.userId }, include: { expert: { select: { id: true, profile: { select: { fullName: true } }, expertProfile: true } } }, orderBy: { scheduledAt: "desc" } });
    return res.json({ success: true, data: items, message: "Your consultations retrieved" });
  }
  if (role === "EXPERT") {
    const items = await prisma.consultation.findMany({ where: { expertId: req.auth!.userId }, orderBy: { scheduledAt: "desc" } });
    return res.json({ success: true, data: items, message: "Consultation requests retrieved" });
  }
  throw new AppError(403, "FORBIDDEN", "Consultation access unavailable");
});

consultationsRouter.patch("/:id/status", requireRole("EXPERT"), requireVerifiedExpert, async (req, res) => {
  const input = z.object({ status: z.enum(["ACCEPTED","REJECTED","COMPLETED","CANCELLED"]), expertResponse: z.string().trim().max(5000).optional(), rejectionReason: z.string().trim().max(500).optional() }).parse(req.body);
  const consultation = await prisma.consultation.findUnique({ where: { id: String(req.params.id) } });
  if (!consultation || consultation.expertId !== req.auth!.userId) throw new AppError(404, "CONSULTATION_NOT_FOUND", "Consultation not found");
  const allowed =
    consultation.status === "PENDING" && ["ACCEPTED","REJECTED"].includes(input.status) ||
    consultation.status === "ACCEPTED" && ["COMPLETED","CANCELLED"].includes(input.status);
  if (!allowed) throw new AppError(409, "INVALID_STATUS_TRANSITION", "This consultation status transition is not allowed");
  if (input.status === "REJECTED" && !input.rejectionReason) throw new AppError(400, "REJECTION_REASON_REQUIRED", "A rejection reason is required");
  const updated = await prisma.consultation.update({ where: { id: consultation.id }, data: { status: input.status, expertResponse: input.expertResponse, rejectionReason: input.rejectionReason } });
  if (consultation.farmerId) await prisma.notification.create({ data: { userId: consultation.farmerId, type: "CONSULTATION", title: `Consultation ${input.status.toLowerCase()}`, message: `${consultation.topic} is ${input.status.toLowerCase()}` } });
  res.json({ success: true, data: updated, message: "Consultation status updated" });
});

consultationsRouter.patch("/:id/cancel", requireRole("FARMER"), async (req, res) => {
  const consultation = await prisma.consultation.findUnique({ where: { id: String(req.params.id) } });
  if (!consultation || consultation.farmerId !== req.auth!.userId) throw new AppError(404, "CONSULTATION_NOT_FOUND", "Consultation not found");
  if (!["PENDING","ACCEPTED"].includes(consultation.status)) throw new AppError(409, "INVALID_STATUS_TRANSITION", "This consultation cannot be cancelled");
  const updated = await prisma.consultation.update({ where: { id: consultation.id }, data: { status: "CANCELLED" } });
  await prisma.notification.create({ data: { userId: consultation.expertId, type: "CONSULTATION", title: "Consultation cancelled", message: `${consultation.topic} was cancelled by the farmer` } });
  res.json({ success: true, data: updated, message: "Consultation cancelled" });
});
