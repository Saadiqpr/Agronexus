import { Router } from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { requireAuth } from "../../middleware/auth";
import { AppError } from "../../errors/AppError";

/* eslint-disable @typescript-eslint/no-explicit-any */

export const ordersRouter = Router();
ordersRouter.use(requireAuth);

const checkoutSchema = z.object({
  buyerName: z.string().trim().min(2).max(100),
  buyerPhone: z.string().trim().min(7).max(20),
  deliveryAddress: z.string().trim().min(5).max(255),
  deliveryCity: z.string().trim().min(2).max(80),
  deliveryProvince: z.string().trim().min(2).max(80),
});

async function serializeOrder(order: any) {
  return {
    ...order,
    subtotalPkr: order.subtotalPkr?.toString(),
    items: order.items?.map((item: any) => ({
      ...item,
      quantity: item.quantity.toString(),
      unitPricePkr: item.unitPricePkr.toString(),
      product: item.product ? { ...item.product, pricePkr: item.product.pricePkr?.toString(), stock: item.product.stock?.toString() } : undefined,
    })),
  };
}

async function findOwnedOrder(id: string, userId: string, role: string) {
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      buyer: { select: { id: true, role: true, profile: { select: { fullName: true, city: true } } } },
      items: { include: { product: { select: { id: true, name: true, weightUnit: true, sellerId: true, seller: { select: { id: true, role: true, profile: { select: { fullName: true, city: true, province: true } } } } } } } },
      invoice: true,
    },
  });
  if (!order) throw new AppError(404, "ORDER_NOT_FOUND", "Order not found");
  if (role === "ADMIN") return order;
  if (role === "BUYER" && order.buyerId === userId) return order;
  if (role === "FARMER" && order.items.some((item) => item.product.sellerId === userId)) return order;
  throw new AppError(403, "FORBIDDEN", "You cannot access this order");
}

ordersRouter.post("/", async (req, res) => {
  if (req.auth!.role !== "BUYER") throw new AppError(403, "FORBIDDEN", "Only buyers can place orders");
  const input = checkoutSchema.parse(req.body);
  const idempotencyKey = req.headers["x-idempotency-key"];
  if (typeof idempotencyKey === "string") {
    const existing = await prisma.checkoutIdempotency.findUnique({
      where: { buyerId_key: { buyerId: req.auth!.userId, key: idempotencyKey } },
    });
    if (existing) {
      const ids = existing.orderIds as unknown as string[];
      const orders = await prisma.order.findMany({
        where: { id: { in: ids }, buyerId: req.auth!.userId },
        include: { items: { include: { product: true } }, invoice: true },
      });
      return res.status(200).json({ success: true, data: await Promise.all(orders.map(serializeOrder)), message: "Existing order returned" });
    }
  }

  const created = await prisma.$transaction(async (tx) => {
    const cart = await tx.cart.findUnique({ where: { userId: req.auth!.userId }, include: { items: { include: { product: true } } } });
    if (!cart || cart.items.length === 0) throw new AppError(400, "CART_EMPTY", "Cart is empty");

    const bySeller = new Map<string, typeof cart.items>();
    for (const item of cart.items) {
      const sellerItems = bySeller.get(item.product.sellerId) || [];
      sellerItems.push(item);
      bySeller.set(item.product.sellerId, sellerItems);
    }

    const orders: any[] = [];
    for (const [sellerId, items] of bySeller) {
      let subtotal = new Prisma.Decimal(0);
      for (const item of items) {
        const product = await tx.product.findUnique({ where: { id: item.productId } });
        if (!product || !product.active) throw new AppError(404, "PRODUCT_NOT_FOUND", "A product is no longer available");
        if (item.quantity.lte(0) || item.quantity.gt(product.stock.minus(product.reservedStock))) {
          throw new AppError(400, "INSUFFICIENT_STOCK", `${product.name} has insufficient stock`);
        }
        subtotal = subtotal.plus(product.pricePkr.mul(item.quantity));
        const result = await tx.product.updateMany({
          where: { id: product.id, active: true, stock: { gte: item.quantity.plus(product.reservedStock) } },
          data: { stock: { decrement: item.quantity } },
        });
        if (result.count !== 1) throw new AppError(409, "STOCK_CHANGED", "Stock changed during checkout");
      }
      const order = await tx.order.create({
        data: {
          buyerId: req.auth!.userId,
          status: "PENDING",
          subtotalPkr: subtotal,
          buyerName: input.buyerName,
          buyerPhone: input.buyerPhone,
          deliveryAddress: input.deliveryAddress,
          deliveryCity: input.deliveryCity,
          deliveryProvince: input.deliveryProvince,
          paymentMethod: "CASH_ON_DELIVERY",
          items: { create: await Promise.all(items.map(async (item) => {
            const product = await tx.product.findUnique({ where: { id: item.productId } });
            return { productId: item.productId, quantity: item.quantity, unitPricePkr: product!.pricePkr };
          })) },
          invoice: { create: { invoiceNumber: `AN-${Date.now()}-${sellerId.slice(-6).toUpperCase()}`, totalPkr: subtotal } },
        },
        include: { items: { include: { product: true } }, invoice: true },
      });
      void sellerId;
      orders.push(order);
    }
    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    return orders;
  });

  if (typeof idempotencyKey === "string") {
    await prisma.checkoutIdempotency.create({
      data: { buyerId: req.auth!.userId, key: idempotencyKey, orderIds: created.map((order) => order.id) },
    }).catch(() => undefined);
  }
  res.status(201).json({ success: true, data: await Promise.all(created.map(serializeOrder)), message: "Orders placed" });
});

ordersRouter.get("/", async (req, res) => {
  const role = req.auth!.role;
  if (!["BUYER", "FARMER", "ADMIN"].includes(role)) throw new AppError(403, "FORBIDDEN", "Market order access is unavailable for this role");
  const where = role === "BUYER" ? { buyerId: req.auth!.userId }
    : role === "FARMER" ? { items: { some: { product: { sellerId: req.auth!.userId } } } }
      : {};
  const orders = await prisma.order.findMany({
    where,
    include: {
      buyer: { select: { id: true, role: true, profile: { select: { fullName: true, city: true } } } },
      items: { include: { product: { select: { id: true, name: true, weightUnit: true, sellerId: true, seller: { select: { id: true, role: true, profile: { select: { fullName: true, city: true, province: true } } } } } } } },
      invoice: true,
    },
    orderBy: { createdAt: "desc" },
  });
  res.json({ success: true, data: await Promise.all(orders.map(serializeOrder)), message: "Orders retrieved" });
});

ordersRouter.get("/:id", async (req, res) => {
  const order = await findOwnedOrder(req.params.id, req.auth!.userId, req.auth!.role);
  res.json({ success: true, data: await serializeOrder(order), message: "Order retrieved" });
});

ordersRouter.patch("/:id/checkout", async (req, res) => {
  if (req.auth!.role !== "BUYER") throw new AppError(403, "FORBIDDEN", "Only buyers can complete auction checkout");
  const input = checkoutSchema.parse(req.body);
  const order = await findOwnedOrder(req.params.id, req.auth!.userId, req.auth!.role);
  if (!order.auctionId) throw new AppError(400, "NOT_AUCTION_ORDER", "This endpoint is for auction orders");
  const updated = await prisma.order.update({
    where: { id: order.id },
    data: {
      buyerName: input.buyerName,
      buyerPhone: input.buyerPhone,
      deliveryAddress: input.deliveryAddress,
      deliveryCity: input.deliveryCity,
      deliveryProvince: input.deliveryProvince,
    },
  });
  res.json({ success: true, data: await serializeOrder(updated), message: "Auction delivery details saved" });
});

ordersRouter.patch("/:id/status", async (req, res) => {
  const input = z.object({ status: z.enum(["CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"]) }).parse(req.body);
  const order = await findOwnedOrder(req.params.id, req.auth!.userId, req.auth!.role);
  if (req.auth!.role === "BUYER") {
    if (order.status !== "PENDING" || input.status !== "CANCELLED") throw new AppError(409, "INVALID_STATUS_TRANSITION", "Only pending buyer orders can be cancelled");
  } else if (req.auth!.role === "FARMER") {
    const allowed = order.status === "PENDING" && ["CONFIRMED", "CANCELLED"].includes(input.status)
      || order.status === "CONFIRMED" && input.status === "SHIPPED"
      || order.status === "SHIPPED" && input.status === "DELIVERED";
    if (!allowed) throw new AppError(409, "INVALID_STATUS_TRANSITION", "This order status transition is not allowed");
  }

  const updated = await prisma.$transaction(async (tx) => {
    const statusResult = await tx.order.updateMany({
      where: {
        id: order.id,
        status: req.auth!.role === "BUYER" ? "PENDING" : { in: ["PENDING", "CONFIRMED", "SHIPPED"] as any },
      },
      data: { status: input.status },
    });
    if (statusResult.count !== 1) throw new AppError(409, "INVALID_STATUS_TRANSITION", "Order status changed");
    if (input.status === "CANCELLED") {
      for (const item of order.items) {
        await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
      }
    }
    return tx.order.update({ where: { id: order.id }, data: { status: input.status }, include: { items: { include: { product: true } }, invoice: true } });
  });
  res.json({ success: true, data: await serializeOrder(updated), message: "Order status updated" });
});

ordersRouter.get("/:id/invoice", async (req, res) => {
  const order = await findOwnedOrder(req.params.id, req.auth!.userId, req.auth!.role);
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `inline; filename="${order.invoice?.invoiceNumber || order.id}.pdf"`);
  const { default: PDFDocument } = await import("pdfkit");
  const doc = new PDFDocument({ margin: 50 });
  doc.pipe(res);
  doc.fillColor("#123D2B").fontSize(22).text("AgroNexus", { continued: true }).fontSize(12).fillColor("#172B21").text("  Agricultural Marketplace");
  doc.moveDown();
  doc.fontSize(18).text("INVOICE");
  doc.fontSize(10).fillColor("#475569")
    .text(`Invoice: ${order.invoice?.invoiceNumber || "Pending"}`)
    .text(`Order ID: ${order.id}`)
    .text(`Issued: ${order.invoice?.issuedAt.toISOString().slice(0, 10) || order.createdAt.toISOString().slice(0, 10)}`)
    .text(`Status: ${order.status}`)
    .text(`Payment: ${order.paymentMethod} (Cash on Delivery)`);
  doc.moveDown().fillColor("#172B21").fontSize(12).text("Buyer");
  doc.fontSize(10).text(`${order.buyerName} | ${order.buyerPhone}`);
  doc.text(`${order.deliveryAddress}, ${order.deliveryCity}, ${order.deliveryProvince}`);
  const sellers = new Map<string, string>();
  for (const item of order.items) {
    const sellerName = item.product.seller?.profile?.fullName;
    if (sellerName) sellers.set(item.product.sellerId, sellerName);
  }
  if (sellers.size) {
    doc.moveDown().fontSize(12).text("Seller");
    doc.fontSize(10).text([...sellers.values()].join(", "));
  }
  doc.moveDown().text(`Payment status: ${order.status === "CANCELLED" ? "Cancelled" : "Cash on Delivery - Payable"}`);
  doc.moveDown().text("Items");
  let y = doc.y;
  for (const item of order.items) {
    doc.text(`${item.product.name} - ${item.quantity} ${item.product.weightUnit} x PKR ${item.unitPricePkr.toString()}`, 50, y);
    y += 18;
  }
  doc.moveDown(2).fontSize(14).text(`Total: PKR ${order.subtotalPkr.toString()}`);
  doc.end();
});
