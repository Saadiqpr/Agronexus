import { Router } from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { requireAuth, requireRole } from "../../middleware/auth";

export const marketPricesRouter = Router();

marketPricesRouter.get("/", async (req, res) => {
  const commodity = typeof req.query.commodity === "string" ? req.query.commodity : undefined;
  const city = typeof req.query.city === "string" ? req.query.city : undefined;
  const records = await prisma.marketPrice.findMany({
    where: { ...(commodity ? { commodity } : {}), ...(city ? { city } : {}) },
    orderBy: { observedAt: "desc" },
  });
  res.json({ success: true, data: records.map((record) => ({ ...record, pricePkrPerKg: record.pricePkrPerKg.toString(), pricePkrPerMaund: record.pricePkrPerKg.mul(40).toString() })), message: "Market prices retrieved" });
});

marketPricesRouter.use(requireAuth, requireRole("ADMIN"));
marketPricesRouter.post("/", async (req, res) => {
  const input = z.object({ commodity: z.string().trim().min(2), city: z.string().trim().min(2), pricePkrPerKg: z.coerce.number().positive(), source: z.string().trim().min(2), observedAt: z.coerce.date().optional() }).parse(req.body);
  const record = await prisma.marketPrice.create({ data: { commodity: input.commodity, city: input.city, pricePkrPerKg: new Prisma.Decimal(input.pricePkrPerKg), source: input.source, observedAt: input.observedAt || new Date() } });
  res.status(201).json({ success: true, data: { ...record, pricePkrPerKg: record.pricePkrPerKg.toString() }, message: "Market price added" });
});
