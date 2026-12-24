import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/prisma";
import { requireAuth } from "../../middleware/auth";
import { AppError } from "../../errors/AppError";
import { sendConversationMessage } from "./service";

export const messagesRouter = Router();
messagesRouter.use(requireAuth);

messagesRouter.get("/conversations", async (req, res) => {
  const conversations = await prisma.conversation.findMany({
    where: { participants: { some: { userId: req.auth!.userId } } },
    include: { participants: { include: { user: { select: { id: true, role: true, profile: { select: { fullName: true } } } } } }, messages: { take: 1, orderBy: { createdAt: "desc" } } },
    orderBy: { updatedAt: "desc" },
  });
  res.json({ success: true, data: conversations, message: "Conversations retrieved" });
});

messagesRouter.post("/conversations", async (req, res) => {
  const input = z.object({ userId: z.string().min(1) }).parse(req.body);
  if (input.userId === req.auth!.userId) throw new AppError(400, "INVALID_PARTICIPANT", "Cannot create a conversation with yourself");
  const existing = await prisma.conversation.findFirst({ where: { AND: [{ participants: { some: { userId: req.auth!.userId } } }, { participants: { some: { userId: input.userId } } }] }, include: { participants: true } });
  if (existing) return res.json({ success: true, data: existing, message: "Conversation retrieved" });
  const conversation = await prisma.conversation.create({ data: { participants: { create: [{ userId: req.auth!.userId }, { userId: input.userId }] } }, include: { participants: true } });
  res.status(201).json({ success: true, data: conversation, message: "Conversation created" });
});

messagesRouter.get("/conversations/:id/messages", async (req, res) => {
  const member = await prisma.conversationParticipant.findUnique({ where: { conversationId_userId: { conversationId: req.params.id, userId: req.auth!.userId } } });
  if (!member) throw new AppError(403, "FORBIDDEN", "You are not a member of this conversation");
  const messages = await prisma.message.findMany({ where: { conversationId: req.params.id }, include: { sender: { select: { id: true, role: true, profile: { select: { fullName: true } } } } }, orderBy: { createdAt: "asc" }, take: 100 });
  res.json({ success: true, data: messages, message: "Messages retrieved" });
});

messagesRouter.post("/conversations/:id/messages", async (req, res) => {
  const input = z.object({ body: z.string().trim().min(1).max(5000) }).parse(req.body);
  const message = await sendConversationMessage(req.params.id, req.auth!.userId, input.body);
  req.app.get("io")?.to(`conversation:${req.params.id}`).emit("message:received", message);
  const recipients = await prisma.conversationParticipant.findMany({ where: { conversationId: req.params.id, userId: { not: req.auth!.userId } }, select: { userId: true } });
  for (const recipient of recipients) req.app.get("io")?.to(`user:${recipient.userId}`).emit("notification", { type: "NEW_MESSAGE" });
  res.status(201).json({ success: true, data: message, message: "Message sent" });
});
