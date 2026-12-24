import http from "http";
import { Server as SocketServer } from "socket.io";
import { createApp } from "./app";
import { env } from "./config/env";
import { logger } from "./utils/logger";
import { verifyAccessToken } from "./utils/tokens";
import { prisma } from "./config/prisma";
import { placeAuctionBid, finalizeExpiredAuctions } from "./modules/auctions/service";
import { sendConversationMessage } from "./modules/messages/service";

const app = createApp();
const httpServer = http.createServer(app);
const io = new SocketServer(httpServer, { cors: { origin: env.FRONTEND_URL, credentials: true } });
app.set("io", io);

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

  socket.join(`user:${socket.data.userId}`);

  socket.on("auction:join", async (auctionId: string, ack?: (value: unknown) => void) => {
    socket.join(`auction:${auctionId}`);
    const auction = await prisma.auction.findUnique({
      where: { id: auctionId },
      include: {
        product: { select: { id: true, name: true, description: true, weightUnit: true, images: true } },
        farmer: { select: { id: true, role: true, profile: { select: { fullName: true, city: true, province: true } } } },
        bids: { take: 20, orderBy: { createdAt: "desc" }, include: { bidder: { select: { id: true, profile: { select: { fullName: true } } } } } },
      },
    });
    const count = io.sockets.adapter.rooms.get(`auction:${auctionId}`)?.size || 0;
    io.to(`auction:${auctionId}`).emit("auction:participants", { auctionId, count });
    ack?.({ success: true, auction: auction ? {
      ...auction,
      startingBidPkr: auction.startingBidPkr.toString(),
      currentBidPkr: auction.currentBidPkr.toString(),
      minimumIncrementPkr: auction.minimumIncrementPkr.toString(),
      quantity: auction.quantity.toString(),
      serverTimestamp: new Date().toISOString(),
    } : null });
  });
  socket.on("auction:leave", (auctionId: string) => socket.leave(`auction:${auctionId}`));
  socket.on("auction:bid", async (payload: { auctionId: string; amountPkr: number }, ack?: (value: unknown) => void) => {
    try {
      const user = await prisma.user.findUnique({ where: { id: socket.data.userId } });
      if (!user) throw new Error("User not found");
      const accepted = await placeAuctionBid(payload.auctionId, user, payload.amountPkr);
      if (!accepted) throw new Error("Auction not found");
      io.to(`auction:${payload.auctionId}`).emit("auction:bid-accepted", {
        auctionId: accepted.id,
        amountPkr: accepted.currentBidPkr.toString(),
      });
      io.to(`auction:${payload.auctionId}`).emit("auction:updated", {
        auctionId: accepted.id,
        currentBidPkr: accepted.currentBidPkr.toString(),
      });
      ack?.({ success: true, currentBidPkr: accepted.currentBidPkr.toString() });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Bid rejected";
      ack?.({ success: false, message });
      socket.emit("auction:bid-rejected", { message });
    }
  });

  socket.on("conversation:join", async (conversationId: string, ack?: (value: unknown) => void) => {
    const member = await prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId, userId: socket.data.userId } },
    });
    if (!member) {
      ack?.({ success: false, message: "Forbidden" });
      return;
    }
    socket.join(`conversation:${conversationId}`);
    ack?.({ success: true });
  });
  socket.on("conversation:leave", (conversationId: string) => socket.leave(`conversation:${conversationId}`));
  socket.on("message:send", async (payload: { conversationId: string; body: string }, ack?: (value: unknown) => void) => {
    try {
      const message = await sendConversationMessage(payload.conversationId, socket.data.userId, payload.body);
      io.to(`conversation:${payload.conversationId}`).emit("message:received", message);
      const recipients = await prisma.conversationParticipant.findMany({
        where: { conversationId: payload.conversationId, userId: { not: socket.data.userId } },
        select: { userId: true },
      });
      for (const recipient of recipients) {
        io.to(`user:${recipient.userId}`).emit("notification", { type: "NEW_MESSAGE" });
      }
      ack?.({ success: true, message });
    } catch (error) {
      ack?.({ success: false, message: error instanceof Error ? error.message : "Message rejected" });
    }
  });
});

let schedulerRunning = false;
const scheduler = setInterval(async () => {
  if (schedulerRunning) return;
  schedulerRunning = true;
  try {
    const completed = await finalizeExpiredAuctions();
    for (const result of completed) {
      io.to(`auction:${result.auctionId}`).emit("auction:completed", result);
    }
  } catch (error) {
    logger.error("Auction scheduler failed", { error: error instanceof Error ? error.message : "unknown" });
  } finally {
    schedulerRunning = false;
  }
}, 5000);
scheduler.unref();

async function shutdown(signal: string) {
  logger.info("Shutting down", { signal });
  clearInterval(scheduler);
  await io.close();
  await prisma.$disconnect();
  httpServer.close(() => process.exit(0));
}

process.once("SIGINT", () => void shutdown("SIGINT"));
process.once("SIGTERM", () => void shutdown("SIGTERM"));

httpServer.listen(env.PORT, () => {
  logger.info("AgroNexus backend listening", { port: env.PORT });
});
