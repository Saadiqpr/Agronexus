import http from "http";
import { Server as SocketServer } from "socket.io";
import { createApp } from "./app";
import { env } from "./config/env";
import { logger } from "./utils/logger";
import { verifyAccessToken } from "./utils/tokens";
import { prisma } from "./config/prisma";
import { Prisma } from "@prisma/client";

const app = createApp();
const httpServer = http.createServer(app);
const io = new SocketServer(httpServer, { cors: { origin: env.FRONTEND_URL, credentials: true } });

io.on("connection", (socket) => {
  try {
    const cookie = socket.handshake.headers.cookie || "";
    const token = cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith("access_token="))?.split("=")[1];
    if (!token) throw new Error("Unauthenticated");
    const payload = verifyAccessToken(decodeURIComponent(token));
    socket.data.userId = payload.sub;
  } catch {
    socket.disconnect(true);
    return;
  }
  socket.on("join-auction", (auctionId: string) => socket.join(`auction:${auctionId}`));
  socket.on("auction:join", async (auctionId: string, ack?: (value: unknown) => void) => {
    socket.join(`auction:${auctionId}`);
    const count = io.sockets.adapter.rooms.get(`auction:${auctionId}`)?.size || 0;
    io.to(`auction:${auctionId}`).emit("auction:participants", { auctionId, count });
    const auction = await prisma.auction.findUnique({ where: { id: auctionId }, include: { bids: { take: 20, orderBy: { createdAt: "desc" }, include: { bidder: { select: { id: true, profile: { select: { fullName: true } } } } } } } });
    ack?.({ success: true, auction });
  });

  setInterval(async () => {
    try {
      await prisma.auction.updateMany({ where: { status: "SCHEDULED", startsAt: { lte: new Date() }, endsAt: { gt: new Date() } }, data: { status: "LIVE" } });
      const expired = await prisma.auction.findMany({ where: { status: { in: ["LIVE", "SCHEDULED"] }, endsAt: { lte: new Date() } }, include: { bids: { take: 1, orderBy: { amountPkr: "desc" } } } });
      for (const auction of expired) {
        await prisma.$transaction(async (tx) => {
          const result = await tx.auction.updateMany({ where: { id: auction.id, status: { in: ["LIVE", "SCHEDULED"] } }, data: { status: "COMPLETED", winnerId: auction.bids[0]?.bidderId || null } });
          if (result.count !== 1) return;
          await tx.product.update({ where: { id: auction.productId }, data: { reservedStock: { decrement: auction.quantity }, ...(auction.bids[0] ? { stock: { decrement: auction.quantity } } : {}) } });
          if (auction.bids[0]) {
            await tx.order.create({ data: { buyerId: auction.bids[0].bidderId, auctionId: auction.id, status: "PENDING", subtotalPkr: auction.bids[0].amountPkr.mul(auction.quantity), paymentMethod: "CASH_ON_DELIVERY", items: { create: { productId: auction.productId, quantity: auction.quantity, unitPricePkr: auction.bids[0].amountPkr } }, invoice: { create: { invoiceNumber: `AN-AUC-${auction.id.slice(-8).toUpperCase()}`, totalPkr: auction.bids[0].amountPkr.mul(auction.quantity) } } } });
            await tx.notification.createMany({ data: [{ userId: auction.bids[0].bidderId, type: "AUCTION", title: "Auction won", message: `You won auction ${auction.title}` }, { userId: auction.farmerId, type: "AUCTION", title: "Auction completed", message: `Auction ${auction.title} completed` }] });
          }
          io.to(`auction:${auction.id}`).emit("auction:completed", { auctionId: auction.id, winnerId: auction.bids[0]?.bidderId || null });
        });
      }
    } catch (error) {
      logger.error("Auction scheduler failed", { error: error instanceof Error ? error.message : "unknown" });
    }
  }, 5000);
  socket.on("auction:leave", (auctionId: string) => socket.leave(`auction:${auctionId}`));
  socket.join(`user:${socket.data.userId}`);
  socket.on("conversation:join", async (conversationId: string, ack?: (value: unknown) => void) => {
    const member = await prisma.conversationParticipant.findUnique({ where: { conversationId_userId: { conversationId, userId: socket.data.userId } } });
    if (!member) { ack?.({ success: false, message: "Forbidden" }); return; }
    socket.join(`conversation:${conversationId}`);
    ack?.({ success: true });
  });
  socket.on("message:send", async (payload: { conversationId: string; body: string }, ack?: (value: unknown) => void) => {
    try {
      const member = await prisma.conversationParticipant.findUnique({ where: { conversationId_userId: { conversationId: payload.conversationId, userId: socket.data.userId } } });
      if (!member) throw new Error("Forbidden");
      const body = payload.body?.trim();
      if (!body || body.length > 5000) throw new Error("Invalid message");
      const message = await prisma.message.create({ data: { conversationId: payload.conversationId, senderId: socket.data.userId, body } });
      io.to(`conversation:${payload.conversationId}`).emit("message:received", message);
      const participants = await prisma.conversationParticipant.findMany({ where: { conversationId: payload.conversationId, userId: { not: socket.data.userId } } });
      for (const participant of participants) {
        await prisma.notification.create({ data: { userId: participant.userId, type: "SYSTEM", title: "New private message", message: "You received a new message" } });
        io.to(`user:${participant.userId}`).emit("notification", { type: "NEW_MESSAGE" });
      }
      ack?.({ success: true, message });
    } catch (error) {
      ack?.({ success: false, message: error instanceof Error ? error.message : "Message rejected" });
    }
  });
  socket.on("auction:bid", async (payload: { auctionId: string; amountPkr: number }, ack?: (value: unknown) => void) => {
    try {
      const user = await prisma.user.findUnique({ where: { id: socket.data.userId } });
      if (!user || user.status === "SUSPENDED") throw new Error("Account cannot participate");
      if (user.role !== "BUYER") throw new Error("Only buyers can bid");
      const accepted = await prisma.$transaction(async (tx) => {
        const auction = await tx.auction.findUnique({ where: { id: payload.auctionId } });
        if (!auction) throw new Error("Auction not found");
        if (auction.status !== "LIVE" || auction.endsAt <= new Date()) throw new Error("Auction is not live");
        if (auction.farmerId === user.id) throw new Error("Cannot bid on your own auction");
        const minimum = auction.currentBidPkr.plus(auction.minimumIncrementPkr);
        if (new Prisma.Decimal(payload.amountPkr).lt(minimum)) throw new Error(`Minimum bid is PKR ${minimum.toString()}`);
        await tx.bid.create({ data: { auctionId: auction.id, bidderId: user.id, amountPkr: new Prisma.Decimal(payload.amountPkr) } });
        return tx.auction.update({ where: { id: auction.id }, data: { currentBidPkr: new Prisma.Decimal(payload.amountPkr) } });
      });
      io.to(`auction:${payload.auctionId}`).emit("auction:bid-accepted", { auctionId: accepted.id, amountPkr: accepted.currentBidPkr.toString(), bidderId: socket.data.userId });
      io.to(`auction:${payload.auctionId}`).emit("auction:updated", { auctionId: accepted.id, currentBidPkr: accepted.currentBidPkr.toString() });
      ack?.({ success: true, currentBidPkr: accepted.currentBidPkr.toString() });
    } catch (error) {
      ack?.({ success: false, message: error instanceof Error ? error.message : "Bid rejected" });
      socket.emit("auction:bid-rejected", { message: error instanceof Error ? error.message : "Bid rejected" });
    }
  });
});

httpServer.listen(env.PORT, () => {
  logger.info("AgroNexus backend listening", { port: env.PORT });
});
