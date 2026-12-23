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

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());
  app.use((req, _res, next) => {
    logger.info("HTTP request", { method: req.method, path: req.path });
    next();
  });
  app.use(csrfProtection);

  app.get("/api/v1/health", (_req, res) => {
    res.json({ success: true, data: { status: "ok" }, message: "Application is available" });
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
  app.use(errorHandler);
  return app;
}


