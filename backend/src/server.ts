import http from "http";
import { Server as SocketServer } from "socket.io";
import { createApp } from "./app";
import { env } from "./config/env";
import { logger } from "./utils/logger";

const app = createApp();
const httpServer = http.createServer(app);
const io = new SocketServer(httpServer, { cors: { origin: env.FRONTEND_URL, credentials: true } });

io.on("connection", (socket) => {
  socket.on("join-auction", (auctionId: string) => socket.join(`auction:${auctionId}`));
});

httpServer.listen(env.PORT, () => {
  logger.info("AgroNexus backend listening", { port: env.PORT });
});
