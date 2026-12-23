import { Router, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { prisma } from "../../config/prisma";
import { requireAuth, requireRole } from "../../middleware/auth";
import { AppError } from "../../errors/AppError";
import { productSchema } from "./validation";

/* eslint-disable @typescript-eslint/no-explicit-any */

export const productsRouter = Router();
const uploadDir = path.resolve(process.cwd(), "uploads");
fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({
  dest: uploadDir,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    cb(null, ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype));
  },
});

async function serializeProduct(product: any) {
  return { ...product, pricePkr: product.pricePkr?.toString(), stock: product.stock?.toString() };
}

productsRouter.get("/categories", async (_req, res) => {
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });
  res.json({ success: true, data: categories, message: "Categories retrieved" });
});

productsRouter.get("/", async (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(48, Math.max(1, Number(req.query.limit || 12)));
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const categoryId = typeof req.query.categoryId === "string" ? req.query.categoryId : undefined;
  const city = typeof req.query.city === "string" ? req.query.city.trim() : "";
  const min = req.query.minPrice ? Number(req.query.minPrice) : undefined;
  const max = req.query.maxPrice ? Number(req.query.maxPrice) : undefined;
  const sort = req.query.sort === "price_asc" ? { pricePkr: "asc" as const }
    : req.query.sort === "price_desc" ? { pricePkr: "desc" as const }
    : { createdAt: "desc" as const };
  const where: Prisma.ProductWhereInput = {
    active: true,
    ...(search ? { name: { contains: search } } : {}),
    ...(categoryId ? { categoryId } : {}),
    ...(city ? { city: { contains: city } } : {}),
    ...(min !== undefined || max !== undefined ? { pricePkr: {
      ...(min !== undefined ? { gte: new Prisma.Decimal(min) } : {}),
      ...(max !== undefined ? { lte: new Prisma.Decimal(max) } : {}),
    } } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.product.findMany({ where, include: { category: true, seller: { select: { id: true, role: true, profile: true } }, images: true }, orderBy: sort, skip: (page - 1) * limit, take: limit }),
    prisma.product.count({ where }),
  ]);
  res.json({ success: true, data: { items: await Promise.all(items.map(serializeProduct)), pagination: { page, limit, total, pages: Math.ceil(total / limit) } }, message: "Products retrieved" });
});

productsRouter.get("/mine", requireAuth, requireRole("FARMER"), async (req, res) => {
  const items = await prisma.product.findMany({ where: { sellerId: req.auth!.userId }, include: { category: true, images: true }, orderBy: { createdAt: "desc" } });
  res.json({ success: true, data: await Promise.all(items.map(serializeProduct)), message: "Your listings retrieved" });
});

productsRouter.get("/:id", async (req, res) => {
  const product = await prisma.product.findUnique({ where: { id: req.params.id }, include: { category: true, seller: { select: { id: true, role: true, profile: true } }, images: true } });
  if (!product || !product.active) throw new AppError(404, "PRODUCT_NOT_FOUND", "Product not found");
  res.json({ success: true, data: await serializeProduct(product), message: "Product retrieved" });
});

productsRouter.use(requireAuth);
productsRouter.post("/", requireRole("FARMER"), upload.single("image"), async (req: Request, res: Response) => {
  const input = productSchema.parse({
    ...req.body,
    pricePkr: req.body.pricePkr,
    stock: req.body.stock,
    active: req.body.active === "false" ? false : req.body.active === "true" ? true : undefined,
  });
  let imageUrl: string | undefined;
  if (req.file) {
    const ext = path.extname(req.file.originalname).toLowerCase();
    const safeExt = [".jpg", ".jpeg", ".png", ".webp"].includes(ext) ? ext : ".jpg";
    const filename = `${crypto.randomUUID()}${safeExt}`;
    fs.renameSync(req.file.path, path.join(uploadDir, filename));
    imageUrl = `/uploads/${filename}`;
  }
  const product = await prisma.product.create({
    data: {
      sellerId: req.auth!.userId,
      categoryId: input.categoryId,
      name: input.name,
      description: input.description,
      pricePkr: new Prisma.Decimal(input.pricePkr),
      stock: new Prisma.Decimal(input.stock),
      weightUnit: input.weightUnit,
      city: input.city,
      province: input.province,
      active: input.active,
      ...(imageUrl ? { images: { create: { url: imageUrl } } } : {}),
    },
  });
  res.status(201).json({ success: true, data: await serializeProduct(product), message: "Product created" });
});

async function updateProduct(req: Request, res: Response) {
  const product = await prisma.product.findUnique({ where: { id: String(req.params.id) } });
  if (!product) throw new AppError(404, "PRODUCT_NOT_FOUND", "Product not found");
  if (product.sellerId !== req.auth!.userId) throw new AppError(403, "FORBIDDEN", "You cannot modify another farmer's product");
  const input = productSchema.partial().parse({
    ...req.body,
    active: req.body.active === "false" ? false : req.body.active === "true" ? true : req.body.active,
  });
  const updated = await prisma.product.update({
    where: { id: product.id },
    data: {
      ...input,
      ...(input.pricePkr !== undefined ? { pricePkr: new Prisma.Decimal(input.pricePkr) } : {}),
      ...(input.stock !== undefined ? { stock: new Prisma.Decimal(input.stock) } : {}),
    },
  });
  res.json({ success: true, data: await serializeProduct(updated), message: "Product updated" });
}

productsRouter.patch("/:id", requireRole("FARMER"), upload.single("image"), updateProduct);
productsRouter.delete("/:id", requireRole("FARMER"), async (req, res) => {
  const productId = String(req.params.id);
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw new AppError(404, "PRODUCT_NOT_FOUND", "Product not found");
  if (product.sellerId !== req.auth!.userId) throw new AppError(403, "FORBIDDEN", "You cannot remove another farmer's product");
  const orderCount = await prisma.orderItem.count({ where: { productId } });
  if (orderCount > 0) throw new AppError(409, "LISTING_IN_USE", "Deactivate this listing instead because it has order history");
  await prisma.product.delete({ where: { id: product.id } });
  res.json({ success: true, data: {}, message: "Product removed" });
});
