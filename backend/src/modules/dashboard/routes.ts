import { Router } from "express";
import { prisma } from "../../config/prisma";
import { requireAuth } from "../../middleware/auth";
import { AppError } from "../../errors/AppError";

export const dashboardRouter = Router();
dashboardRouter.use(requireAuth);

dashboardRouter.get("/overview", async (req, res) => {
  const role = req.auth!.role;
  if (role === "FARMER") {
    const [farms, activeCrops, expenses, pendingOrders, activeAuctions, tasks, reports, consultations, notifications] = await Promise.all([
      prisma.farm.findMany({ where: { ownerId: req.auth!.userId }, include: { crops: true } }),
      prisma.crop.count({ where: { farm: { ownerId: req.auth!.userId }, status: { in: ["SOWN", "GROWING"] } } }),
      prisma.farmExpense.aggregate({ where: { farm: { ownerId: req.auth!.userId } }, _sum: { amount: true } }),
      prisma.order.count({ where: { status: "PENDING", items: { some: { product: { sellerId: req.auth!.userId } } } } }),
      prisma.auction.count({ where: { farmerId: req.auth!.userId, status: { in: ["LIVE", "SCHEDULED"] } } }),
      prisma.farmTask.count({ where: { farm: { ownerId: req.auth!.userId }, completedAt: null } }),
      prisma.diseaseReport.count({ where: { userId: req.auth!.userId } }),
      prisma.consultation.count({ where: { farmerId: req.auth!.userId, status: { in: ["PENDING", "ACCEPTED"] } } }),
      prisma.notification.count({ where: { userId: req.auth!.userId, readAt: null } }),
    ]);
    return res.json({
      success: true,
      data: {
        role,
        farms: farms.length,
        area: farms.reduce((sum, farm) => sum + Number(farm.areaDecimal), 0),
        activeCrops,
        expenses: Number(expenses._sum.amount || 0),
        pendingOrders,
        activeAuctions,
        pendingTasks: tasks,
        diseaseReports: reports,
        upcomingConsultations: consultations,
        unreadNotifications: notifications,
      },
      message: "Farmer dashboard retrieved",
    });
  }

  if (role === "BUYER") {
    const [activeOrders, completedPurchases, spending, cart, activeBids, won] = await Promise.all([
      prisma.order.count({ where: { buyerId: req.auth!.userId, status: { notIn: ["DELIVERED", "CANCELLED", "REFUNDED"] } } }),
      prisma.order.count({ where: { buyerId: req.auth!.userId, status: "DELIVERED" } }),
      prisma.order.aggregate({ where: { buyerId: req.auth!.userId, status: "DELIVERED" }, _sum: { subtotalPkr: true } }),
      prisma.cart.findUnique({ where: { userId: req.auth!.userId }, include: { items: true } }),
      prisma.bid.count({ where: { bidderId: req.auth!.userId, auction: { status: "LIVE" } } }),
      prisma.auction.count({ where: { winnerId: req.auth!.userId, status: "COMPLETED" } }),
    ]);
    return res.json({
      success: true,
      data: {
        role,
        activeOrders,
        completedPurchases,
        totalSpending: spending._sum.subtotalPkr?.toString() || "0",
        cartItems: cart?.items.reduce((sum, item) => sum + Number(item.quantity), 0) || 0,
        activeBids,
        auctionsWon: won,
      },
      message: "Buyer dashboard retrieved",
    });
  }

  if (role === "EXPERT") {
    const [pending, accepted, completed, profile] = await Promise.all([
      prisma.consultation.count({ where: { expertId: req.auth!.userId, status: "PENDING" } }),
      prisma.consultation.count({ where: { expertId: req.auth!.userId, status: "ACCEPTED" } }),
      prisma.consultation.count({ where: { expertId: req.auth!.userId, status: "COMPLETED" } }),
      prisma.expertProfile.findUnique({ where: { userId: req.auth!.userId } }),
    ]);
    return res.json({
      success: true,
      data: { role, pending, accepted, completed, verificationStatus: profile?.verificationStatus || "PENDING" },
      message: "Expert dashboard retrieved",
    });
  }

  if (role === "ADMIN") {
    const [users, farmers, buyers, experts, orders, liveAuctions, posts, pendingExperts] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: "FARMER" } }),
      prisma.user.count({ where: { role: "BUYER" } }),
      prisma.user.count({ where: { role: "EXPERT" } }),
      prisma.order.count(),
      prisma.auction.count({ where: { status: "LIVE" } }),
      prisma.post.count(),
      prisma.expertProfile.count({ where: { verificationStatus: "PENDING" } }),
    ]);
    return res.json({
      success: true,
      data: { role, users, farmers, buyers, experts, orders, liveAuctions, posts, pendingExperts },
      message: "Admin dashboard retrieved",
    });
  }

  throw new AppError(403, "FORBIDDEN", "Unsupported dashboard role");
});
