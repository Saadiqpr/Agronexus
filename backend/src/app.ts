import { farmsRouter } from "./modules/farms/routes";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env";
import { prisma } from "./config/prisma";
import { redis } from "./config/redis";
import { authRouter } from "./modules/auth/auth.routes";
import { usersRouter } from "./modules/users/users.routes";
import { csrfProtection } from "./middleware/csrf";
import { errorHandler } from "./middleware/error";
import { logger } from "./utils/logger";
import path from "path";
import { productsRouter } from "./modules/products/routes";
import { cartRouter } from "./modules/cart/routes";
import { ordersRouter } from "./modules/orders/routes";
import { auctionsRouter } from "./modules/auctions/routes";
import { messagesRouter } from "./modules/messages/routes";
import { notificationsRouter } from "./modules/notifications/routes";
import { weatherRouter } from "./modules/weather/routes";
import { marketPricesRouter } from "./modules/market-prices/routes";
import { consultationsRouter } from "./modules/consultations/routes";
import { communityRouter } from "./modules/community/routes";
import { adminRouter } from "./modules/admin/routes";
import { diseaseRouter } from "./modules/disease/routes";
import { requireAuth } from "./middleware/auth";
import { assistantRouter } from "./modules/assistant/routes";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());
  app.use("/uploads", express.static(path.resolve(process.cwd(), "uploads")));
  app.use((req, _res, next) => {
    logger.info("HTTP request", { method: req.method, path: req.path });
    next();
  });
  app.use(csrfProtection);

  app.get("/api/v1/health", (_req, res) => {
    res.json({ success: true, data: { status: "ok" }, message: "Application is available" });
  });
  app.get("/api/v1/public/platform", async (_req, res) => {
    const [farmers, buyers, products] = await Promise.all([
      prisma.user.count({ where: { role: "FARMER", status: "ACTIVE" } }),
      prisma.user.count({ where: { role: "BUYER", status: "ACTIVE" } }),
      prisma.product.count({ where: { active: true, stock: { gt: 0 } } }),
    ]);
    const featured = await prisma.product.findMany({
      where: { active: true, stock: { gt: 0 } },
      include: { seller: { include: { profile: true } }, category: true, images: true },
      take: 6,
      orderBy: { createdAt: "desc" },
    });
    res.json({
      success: true,
      data: {
        stats: { farmers, buyers, products },
        featured: featured.map((product) => ({
          ...product,
          pricePkr: product.pricePkr.toString(),
          stock: product.stock.toString(),
          seller: {
            id: product.seller.id,
            role: product.seller.role,
            profile: product.seller.profile,
          },
        })),
      },
      message: "Platform information retrieved",
    });
  });
  app.get("/api/v1/health/ready", async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      if (env.REDIS_ENABLED === "false" && env.NODE_ENV !== "production") {
        return res.json({ success: true, data: { database: "connected", redis: "disabled" }, message: "Database ready" });
      }
      let redisReady = true;
      try {
        if (redis.status === "wait") await redis.connect();
        await redis.ping();
      } catch {
        redisReady = false;
      }
      const status = redisReady ? 200 : 503;
      res.status(status).json({
        success: status === 200,
        data: { database: "connected", redis: redisReady ? "connected" : "unavailable" },
        message: status === 200 ? "Dependencies are ready" : "One or more dependencies are unavailable",
      });

      app.get("/api/v1/dashboard/overview", requireAuth, async (req, res) => {
        const role=req.auth!.role;
        if(role==="FARMER"){
          const [farms,activeCrops,expenses,pendingOrders,auctions,tasks,reports,consultations,notifications]=await Promise.all([
            prisma.farm.findMany({where:{ownerId:req.auth!.userId},include:{crops:true}}),
            prisma.crop.count({where:{farm:{ownerId:req.auth!.userId},status:{in:["SOWN","GROWING"]}}}),
            prisma.farmExpense.aggregate({where:{farm:{ownerId:req.auth!.userId}},_sum:{amount:true}}),
            prisma.order.count({where:{status:"PENDING",items:{some:{product:{sellerId:req.auth!.userId}}}}}),
            prisma.auction.count({where:{farmerId:req.auth!.userId,status:{in:["LIVE","SCHEDULED"]}}}),
            prisma.farmTask.count({where:{farm:{ownerId:req.auth!.userId},completedAt:null}}),
            prisma.diseaseReport.count({where:{userId:req.auth!.userId}}),
            prisma.consultation.count({where:{farmerId:req.auth!.userId,status:{in:["PENDING","ACCEPTED"]}}}),
            prisma.notification.count({where:{userId:req.auth!.userId,readAt:null}})
          ]);
          return res.json({success:true,data:{role,farms:farms.length,area:farms.reduce((sum,f)=>sum+Number(f.areaDecimal),0),activeCrops,expenses:Number(expenses._sum.amount||0),pendingOrders,activeAuctions:auctions,pendingTasks:tasks,diseaseReports:reports,upcomingConsultations:consultations,unreadNotifications:notifications},message:"Farmer dashboard retrieved"});
        }
        if(role==="BUYER"){
          const [activeOrders,completedPurchases,spending,cart,activeBids,won]=await Promise.all([
            prisma.order.count({where:{buyerId:req.auth!.userId,status:{notIn:["DELIVERED","CANCELLED","REFUNDED"]}}}),
            prisma.order.count({where:{buyerId:req.auth!.userId,status:"DELIVERED"}}),
            prisma.order.aggregate({where:{buyerId:req.auth!.userId,status:"DELIVERED"},_sum:{subtotalPkr:true}}),
            prisma.cart.findUnique({where:{userId:req.auth!.userId},include:{items:true}}),
            prisma.bid.count({where:{bidderId:req.auth!.userId,auction:{status:"LIVE"}}}),
            prisma.auction.count({where:{winnerId:req.auth!.userId,status:"COMPLETED"}})
          ]);
          return res.json({success:true,data:{role,activeOrders,completedPurchases,totalSpending:spending._sum.subtotalPkr?.toString()||"0",cartItems:cart?.items.reduce((sum,i)=>sum+Number(i.quantity),0)||0,activeBids,auctionsWon:won},message:"Buyer dashboard retrieved"});
        }
        if(role==="EXPERT"){
          const [pending,accepted,completed,profile]=await Promise.all([
            prisma.consultation.count({where:{expertId:req.auth!.userId,status:"PENDING"}}),
            prisma.consultation.count({where:{expertId:req.auth!.userId,status:"ACCEPTED"}}),
            prisma.consultation.count({where:{expertId:req.auth!.userId,status:"COMPLETED"}}),
            prisma.expertProfile.findUnique({where:{userId:req.auth!.userId}})
          ]);
          return res.json({success:true,data:{role,pending,accepted,completed,verificationStatus:profile?.verificationStatus||"PENDING"},message:"Expert dashboard retrieved"});
        }
        if(role==="ADMIN"){
          const [users,farmers,buyers,experts,orders,liveAuctions,posts,pendingExperts]=await Promise.all([
            prisma.user.count(),prisma.user.count({where:{role:"FARMER"}}),prisma.user.count({where:{role:"BUYER"}}),prisma.user.count({where:{role:"EXPERT"}}),prisma.order.count(),prisma.auction.count({where:{status:"LIVE"}}),prisma.post.count(),prisma.expertProfile.count({where:{verificationStatus:"PENDING"}})
          ]);
          return res.json({success:true,data:{role,users,farmers,buyers,experts,orders,liveAuctions,posts,pendingExperts},message:"Admin dashboard retrieved"});
        }
        return res.status(403).json({success:false,error:{code:"FORBIDDEN",message:"Unsupported dashboard role"}});
      });
    } catch {
      res.status(503).json({
        success: false,
        error: { code: "NOT_READY", message: "Required dependencies are unavailable" },
      });
    }
  });

  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/users", usersRouter);
  app.use("/api/v1/farms", farmsRouter);
  app.use("/api/v1/products", productsRouter);
  app.use("/api/v1/cart", cartRouter);
  app.use("/api/v1/orders", ordersRouter);
  app.use("/api/v1/auctions", auctionsRouter);
  app.use("/api/v1/messages", messagesRouter);
  app.use("/api/v1/notifications", notificationsRouter);
  app.use("/api/v1/weather", weatherRouter);
  app.use("/api/v1/market-prices", marketPricesRouter);
  app.use("/api/v1/consultations", consultationsRouter);
  app.use("/api/v1/community", communityRouter);
  app.use("/api/v1/admin", adminRouter);
  app.use("/api/v1/disease", diseaseRouter);
  app.use("/api/v1/assistant", assistantRouter);
  app.use(errorHandler);
  return app;
}


