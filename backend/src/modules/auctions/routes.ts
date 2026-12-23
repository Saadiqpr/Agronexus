import { Router } from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { AuctionStatus } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { requireAuth, requireRole } from "../../middleware/auth";
import { AppError } from "../../errors/AppError";

/* eslint-disable @typescript-eslint/no-explicit-any */

export const auctionsRouter = Router();

const auctionSchema = z.object({
  title: z.string().trim().min(3).max(160),
  productId: z.string().min(1),
  description: z.string().trim().min(10).max(5000),
  quantity: z.coerce.number().positive().finite(),
  startingBidPkr: z.coerce.number().positive().finite(),
  minimumIncrementPkr: z.coerce.number().positive().finite(),
  city: z.string().trim().min(2).max(80),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
});

auctionsRouter.get("/", async (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  await finalizeExpiredAuctions();
  const auctions = await prisma.auction.findMany({
    where: {
      ...(status ? { status: status as AuctionStatus } : {}),
      ...(search ? { title: { contains: search } } : {}),
    },
    include: { product: { select: { id: true, name: true, weightUnit: true, images: true } }, farmer: { select: { id: true, role: true, profile: { select: { fullName: true, city: true } } } }, bids: { take: 10, orderBy: { amountPkr: "desc" }, include: { bidder: { select: { id: true, profile: { select: { fullName: true } } } } } } },
    orderBy: { startsAt: "asc" },
  });
  res.json({ success: true, data: auctions.map((auction) => ({
    ...auction,
    startingBidPkr: auction.startingBidPkr.toString(),
    currentBidPkr: auction.currentBidPkr.toString(),
    minimumIncrementPkr: auction.minimumIncrementPkr.toString(),
    quantity: auction.quantity.toString(),
    bidCount: auction.bids.length,
  })), message: "Auctions retrieved" });
});

auctionsRouter.use(requireAuth);
auctionsRouter.post("/", requireRole("FARMER"), async (req, res) => {
  const input = auctionSchema.parse(req.body);
  if (input.endsAt <= input.startsAt) throw new AppError(400, "INVALID_AUCTION_TIME", "End time must be after start time");
  if (input.endsAt.getTime() - input.startsAt.getTime() < 60_000) throw new AppError(400, "INVALID_AUCTION_TIME", "Auction duration must be at least one minute");
  const product = await prisma.product.findFirst({ where: { id: input.productId, sellerId: req.auth!.userId, active: true } });
  if (!product) throw new AppError(404, "PRODUCT_NOT_FOUND", "Product not found or not owned by you");
  if (input.quantity > Number(product.stock.minus(product.reservedStock))) throw new AppError(400, "INSUFFICIENT_STOCK", "Available inventory is insufficient");

  const auction = await prisma.$transaction(async (tx) => {
    const reserved = await tx.product.updateMany({
      where: { id: product.id, stock: { gte: new Prisma.Decimal(input.quantity).plus(product.reservedStock) }, reservedStock: { gte: product.reservedStock } },
      data: { reservedStock: { increment: new Prisma.Decimal(input.quantity) } },
    });
    if (reserved.count !== 1) throw new AppError(409, "STOCK_CHANGED", "Product inventory changed");
    return tx.auction.create({
      data: {
        title: input.title,
        farmerId: req.auth!.userId,
        productId: product.id,
        description: input.description,
        startingBidPkr: new Prisma.Decimal(input.startingBidPkr),
        currentBidPkr: new Prisma.Decimal(input.startingBidPkr),
        minimumIncrementPkr: new Prisma.Decimal(input.minimumIncrementPkr),
        quantity: new Prisma.Decimal(input.quantity),
        weightUnit: product.weightUnit,
        city: input.city,
        status: input.startsAt <= new Date() ? "LIVE" : "SCHEDULED",
        startsAt: input.startsAt,
        endsAt: input.endsAt,
      },
    });
  });
  res.status(201).json({ success: true, data: serializeAuction(auction), message: "Auction created" });
});

auctionsRouter.get("/:id", async (req, res) => {
  await finalizeExpiredAuctions();
  const auction = await prisma.auction.findUnique({
    where: { id: req.params.id },
    include: { product: { select: { id: true, name: true, description: true, weightUnit: true, images: true } }, farmer: { select: { id: true, role: true, profile: { select: { fullName: true, city: true, province: true } } } }, bids: { take: 20, orderBy: { createdAt: "desc" }, include: { bidder: { select: { id: true, profile: { select: { fullName: true } } } } } } },
  });
  if (!auction) throw new AppError(404, "AUCTION_NOT_FOUND", "Auction not found");
  res.json({ success: true, data: serializeAuction(auction), message: "Auction retrieved" });
});

auctionsRouter.post("/:id/bid", requireRole("BUYER"), async (req, res) => {
  const input = z.object({ amountPkr: z.coerce.number().positive().finite() }).parse(req.body);
  const result = await prisma.$transaction(async (tx) => {
    const auction = await tx.auction.findUnique({ where: { id: String(req.params.id) }, include: { bids: { orderBy: { amountPkr: "desc" }, take: 1 } } });
    if (!auction) throw new AppError(404, "AUCTION_NOT_FOUND", "Auction not found");
    if (auction.status !== "LIVE" || auction.endsAt <= new Date()) throw new AppError(409, "AUCTION_NOT_LIVE", "Auction is not accepting bids");
    if (auction.farmerId === req.auth!.userId) throw new AppError(403, "FORBIDDEN", "Farmers cannot bid on their own auctions");
    const minimum = auction.currentBidPkr.plus(auction.minimumIncrementPkr);
    if (new Prisma.Decimal(input.amountPkr).lt(minimum)) throw new AppError(400, "BID_TOO_LOW", `Minimum bid is PKR ${minimum.toString()}`);
    await tx.bid.create({ data: { auctionId: auction.id, bidderId: req.auth!.userId, amountPkr: new Prisma.Decimal(input.amountPkr) } });
    return tx.auction.update({
      where: { id: auction.id },
      data: { currentBidPkr: new Prisma.Decimal(input.amountPkr) },
    });
  });
  res.status(201).json({ success: true, data: serializeAuction(result), message: "Bid accepted" });
});

function serializeAuction(auction: any) {
  return {
    ...auction,
    startingBidPkr: auction.startingBidPkr?.toString(),
    currentBidPkr: auction.currentBidPkr?.toString(),
    minimumIncrementPkr: auction.minimumIncrementPkr?.toString(),
    quantity: auction.quantity?.toString(),
  };
}

async function finalizeExpiredAuctions() {
  const expired = await prisma.auction.findMany({ where: { status: { in: ["LIVE", "SCHEDULED"] }, endsAt: { lte: new Date() } }, include: { bids: { orderBy: { amountPkr: "desc" }, take: 1 }, product: true } });
  for (const auction of expired) {
    await prisma.$transaction(async (tx) => {
      const locked = await tx.auction.updateMany({ where: { id: auction.id, status: { in: ["LIVE", "SCHEDULED"] } }, data: { status: "COMPLETED", winnerId: auction.bids[0]?.bidderId || null } });
      if (locked.count !== 1) return;
      await tx.product.update({ where: { id: auction.productId }, data: { reservedStock: { decrement: auction.quantity }, ...(auction.bids[0] ? { stock: { decrement: auction.quantity } } : {}) } });
      if (auction.bids[0]) {
        await tx.order.create({
          data: {
            buyerId: auction.bids[0].bidderId,
            auctionId: auction.id,
            status: "PENDING",
            subtotalPkr: auction.bids[0].amountPkr.mul(auction.quantity),
            buyerName: "",
            buyerPhone: "",
            deliveryAddress: "",
            paymentMethod: "CASH_ON_DELIVERY",
            items: { create: { productId: auction.productId, quantity: auction.quantity, unitPricePkr: auction.bids[0].amountPkr } },
            invoice: { create: { invoiceNumber: `AN-AUC-${auction.id.slice(-8).toUpperCase()}`, totalPkr: auction.bids[0].amountPkr.mul(auction.quantity) } },
          },
        });
      }
    });
  }
}
