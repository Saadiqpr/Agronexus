import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { AppError } from "../../errors/AppError";

export interface AuctionBidUser {
  id: string;
  role: "BUYER" | "FARMER" | "EXPERT" | "ADMIN";
  status: "ACTIVE" | "SUSPENDED" | "PENDING";
}

export async function placeAuctionBid(auctionId: string, user: AuctionBidUser, amount: number) {
  if (user.role !== "BUYER") throw new AppError(403, "FORBIDDEN", "Only buyers can bid");
  if (user.status !== "ACTIVE") throw new AppError(403, "ACCOUNT_NOT_ACTIVE", "Account cannot participate");
  if (!Number.isFinite(amount) || amount <= 0) throw new AppError(400, "INVALID_BID", "Invalid bid amount");

  return prisma.$transaction(async (tx) => {
    const auction = await tx.auction.findUnique({ where: { id: auctionId } });
    if (!auction) throw new AppError(404, "AUCTION_NOT_FOUND", "Auction not found");
    if (auction.status !== "LIVE") throw new AppError(409, "AUCTION_NOT_LIVE", "Auction is not live");
    if (auction.startsAt > new Date()) throw new AppError(409, "AUCTION_NOT_STARTED", "Auction has not started");
    if (auction.endsAt <= new Date()) throw new AppError(409, "AUCTION_EXPIRED", "Auction has expired");
    if (auction.farmerId === user.id) throw new AppError(403, "FORBIDDEN", "Farmers cannot bid on their own auction");

    const bidAmount = new Prisma.Decimal(amount);
    const minimum = auction.currentBidPkr.plus(auction.minimumIncrementPkr);
    if (bidAmount.lt(minimum)) {
      throw new AppError(400, "BID_TOO_LOW", `Minimum bid is PKR ${minimum.toString()}`, { minimumPkr: minimum.toString(), currentBidPkr: auction.currentBidPkr.toString() });
    }

    const updated = await tx.auction.updateMany({
      where: {
        id: auctionId,
        status: "LIVE",
        startsAt: { lte: new Date() },
        endsAt: { gt: new Date() },
        currentBidPkr: auction.currentBidPkr,
      },
      data: { currentBidPkr: bidAmount },
    });
    if (updated.count !== 1) {
      const latest = await tx.auction.findUnique({ where: { id: auctionId } });
      const latestMinimum = latest ? latest.currentBidPkr.plus(latest.minimumIncrementPkr) : minimum;
      throw new AppError(409, "BID_SUPERSEDED", `The highest bid changed. Minimum bid is PKR ${latestMinimum.toString()}`, {
        minimumPkr: latestMinimum.toString(),
        currentBidPkr: latest?.currentBidPkr.toString() || auction.currentBidPkr.toString(),
      });
    }

    const previousBid = await tx.bid.findFirst({
      where: { auctionId },
      orderBy: { amountPkr: "desc" },
    });
    if (previousBid && previousBid.bidderId !== user.id) {
      await tx.notification.create({
        data: {
          userId: previousBid.bidderId,
          type: "AUCTION",
          title: "You were outbid",
          message: `A new bid of PKR ${bidAmount.toString()} was placed`,
        },
      });
    }

    await tx.bid.create({
      data: { auctionId, bidderId: user.id, amountPkr: bidAmount },
    });
    return tx.auction.findUnique({
      where: { id: auctionId },
      include: {
        bids: {
          take: 20,
          orderBy: { createdAt: "desc" },
          include: { bidder: { select: { id: true, profile: { select: { fullName: true } } } } },
        },
      },
    });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function finalizeExpiredAuctions() {
  const now = new Date();
  await prisma.auction.updateMany({
    where: { status: "SCHEDULED", startsAt: { lte: now }, endsAt: { gt: now } },
    data: { status: "LIVE" },
  });

  const expired = await prisma.auction.findMany({
    where: { status: { in: ["LIVE", "SCHEDULED"] }, endsAt: { lte: now } },
    include: { bids: { take: 1, orderBy: { amountPkr: "desc" } } },
  });

  const completed: Array<{ auctionId: string; winnerId: string | null }> = [];
  for (const auction of expired) {
    await prisma.$transaction(async (tx) => {
      const result = await tx.auction.updateMany({
        where: { id: auction.id, status: { in: ["LIVE", "SCHEDULED"] } },
        data: { status: "COMPLETED", winnerId: auction.bids[0]?.bidderId || null },
      });
      if (result.count !== 1) return;

      await tx.product.update({
        where: { id: auction.productId },
        data: {
          reservedStock: { decrement: auction.quantity },
          ...(auction.bids[0] ? { stock: { decrement: auction.quantity } } : {}),
        },
      });

      if (auction.bids[0]) {
        const existingOrder = await tx.order.findFirst({ where: { auctionId: auction.id } });
        if (!existingOrder) {
          const total = auction.bids[0].amountPkr.mul(auction.quantity);
          await tx.order.create({
            data: {
              buyerId: auction.bids[0].bidderId,
              auctionId: auction.id,
              status: "PENDING",
              subtotalPkr: total,
              paymentMethod: "CASH_ON_DELIVERY",
              items: { create: { productId: auction.productId, quantity: auction.quantity, unitPricePkr: auction.bids[0].amountPkr } },
              invoice: { create: { invoiceNumber: `AN-AUC-${auction.id.slice(-8).toUpperCase()}`, totalPkr: total } },
            },
          });
        }
        await tx.notification.create({
          data: { userId: auction.bids[0].bidderId, type: "AUCTION", title: "Auction won", message: `You won ${auction.title}` },
        });
        await tx.notification.create({
          data: { userId: auction.farmerId, type: "AUCTION", title: "Auction completed", message: `${auction.title} completed` },
        });
      }
      completed.push({ auctionId: auction.id, winnerId: auction.bids[0]?.bidderId || null });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }
  return completed;
}
