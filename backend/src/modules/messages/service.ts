import { prisma } from "../../config/prisma";
import { AppError } from "../../errors/AppError";

export async function sendConversationMessage(conversationId: string, senderId: string, body: string) {
  const text = body?.trim();
  if (!text || text.length > 5000) throw new AppError(400, "INVALID_MESSAGE", "Message must contain 1 to 5000 characters");
  const member = await prisma.conversationParticipant.findUnique({
    where: { conversationId_userId: { conversationId, userId: senderId } },
  });
  if (!member) throw new AppError(403, "FORBIDDEN", "You are not a member of this conversation");

  return prisma.$transaction(async (tx) => {
    const message = await tx.message.create({
      data: { conversationId, senderId, body: text },
      include: { sender: { select: { id: true, role: true, profile: { select: { fullName: true } } } } },
    });
    await tx.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } });
    const recipients = await tx.conversationParticipant.findMany({
      where: { conversationId, userId: { not: senderId } },
      select: { userId: true },
    });
    await tx.notification.createMany({
      data: recipients.map((recipient) => ({
        userId: recipient.userId,
        type: "SYSTEM" as const,
        title: "New private message",
        message: "You received a new message",
      })),
    });
    return message;
  });
}
