import { Router } from "express";
import { prisma } from "../../config/prisma";
import { requireAuth } from "../../middleware/auth";

export const notificationsRouter = Router();
notificationsRouter.use(requireAuth);

notificationsRouter.get("/", async (req, res) => {
  const notifications = await prisma.notification.findMany({ where: { userId: req.auth!.userId }, orderBy: { createdAt: "desc" }, take: 50 });
  res.json({ success: true, data: notifications, message: "Notifications retrieved" });
});

notificationsRouter.patch("/:id/read", async (req, res) => {
  await prisma.notification.updateMany({ where: { id: req.params.id, userId: req.auth!.userId, readAt: null }, data: { readAt: new Date() } });
  res.json({ success: true, data: {}, message: "Notification marked read" });
});

notificationsRouter.post("/read-all", async (req, res) => {
  await prisma.notification.updateMany({ where: { userId: req.auth!.userId, readAt: null }, data: { readAt: new Date() } });
  res.json({ success: true, data: {}, message: "Notifications marked read" });
});
