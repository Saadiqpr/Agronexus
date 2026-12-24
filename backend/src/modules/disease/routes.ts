import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { prisma } from "../../config/prisma";
import { requireAuth, requireRole } from "../../middleware/auth";
import { AppError } from "../../errors/AppError";

export const diseaseRouter = Router();
const aiUrl = process.env.AI_SERVICE_URL || "http://127.0.0.1:8000";
const uploadDir = path.resolve(process.cwd(), "uploads", "disease");
fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({ dest: uploadDir, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (_req,file,callback)=>callback(null,["image/jpeg","image/png","image/webp"].includes(file.mimetype)) });

diseaseRouter.use(requireAuth, requireRole("FARMER"));
diseaseRouter.get("/status", async (_req,res)=>{
  try {
    const response = await fetch(`${aiUrl}/health`, { signal: AbortSignal.timeout(3000) });
    const data = await response.json();
    res.json({ success: true, data: { available: response.ok, ...data }, message: "AI service status retrieved" });
  } catch {
    res.status(503).json({ success: false, error: { code: "AI_UNAVAILABLE", message: "AI disease service is unavailable" } });
  }
});
diseaseRouter.get("/supported-crops", async (_req,res)=>{
  try {
    const response = await fetch(`${aiUrl}/supported-crops`, { signal: AbortSignal.timeout(3000) });
    if (!response.ok) throw new Error("AI unavailable");
    res.json({ success: true, data: await response.json(), message: "Supported crops retrieved" });
  } catch {
    throw new AppError(503, "AI_UNAVAILABLE", "AI disease service is unavailable");
  }
});
diseaseRouter.post("/analyze", upload.single("image"), async (req,res)=>{
  if (!req.file) throw new AppError(400, "INVALID_IMAGE", "A valid image is required");
  const ext = path.extname(req.file.originalname).toLowerCase();
  const safeExt = [".jpg",".jpeg",".png",".webp"].includes(ext) ? ext : ".jpg";
  const filename = `${crypto.randomUUID()}${safeExt}`;
  const safePath = path.join(uploadDir, filename);
  fs.renameSync(req.file.path, safePath);
  const form = new FormData();
  form.append("file", new Blob([fs.readFileSync(safePath)], { type: req.file.mimetype }), filename);
  try {
    const response = await fetch(`${aiUrl}/predict`, { method:"POST", body:form, signal:AbortSignal.timeout(30000) });
    if (!response.ok) {
      const error = await response.json().catch(()=>({detail:"AI inference failed"}));
      throw new AppError(response.status === 503 ? 503 : 400, "AI_INFERENCE_FAILED", typeof error.detail === "string" ? error.detail : "AI inference failed");
    }
    const result = await response.json();
    const report = await prisma.diseaseReport.create({ data:{
      userId:req.auth!.userId,
      imageUrl:`/uploads/disease/${filename}`,
      prediction:result.predicted_class,
      cropName:result.crop_name,
      diseaseName:result.disease_name,
      alternatives:result.top_predictions,
      modelName:result.model_id,
      inferenceDurationMs:result.inference_duration_ms,
      confidence:result.model_confidence,
      status:result.health_status,
    }});
    res.status(201).json({ success:true, data:{ id:report.id, imageUrl:report.imageUrl, ...result, createdAt:report.createdAt }, message:"Analysis completed" });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(503, "AI_UNAVAILABLE", "AI disease service is unavailable");
  }
});
diseaseRouter.get("/history", async (req,res)=>{
  const reports=await prisma.diseaseReport.findMany({where:{userId:req.auth!.userId},orderBy:{createdAt:"desc"}});
  res.json({success:true,data:reports,message:"Disease report history retrieved"});
});
diseaseRouter.get("/:id", async (req,res)=>{
  const report=await prisma.diseaseReport.findUnique({where:{id:String(req.params.id)}});
  if(!report||report.userId!==req.auth!.userId)throw new AppError(404,"REPORT_NOT_FOUND","Disease report not found");
  res.json({success:true,data:report,message:"Disease report retrieved"});
});
diseaseRouter.delete("/:id", async (req,res)=>{
  const report=await prisma.diseaseReport.findUnique({where:{id:String(req.params.id)}});
  if(!report||report.userId!==req.auth!.userId)throw new AppError(404,"REPORT_NOT_FOUND","Disease report not found");
  await prisma.diseaseReport.delete({where:{id:report.id}});
  res.json({success:true,data:{},message:"Disease report deleted"});
});
