import { Router } from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { requireAuth, requireRole } from "../../middleware/auth";
import { AppError } from "../../errors/AppError";

export const cartRouter = Router();
cartRouter.use(requireAuth, requireRole("BUYER"));

async function getCart(userId: string) {
  let cart = await prisma.cart.findUnique({ where: { userId }, include: { items: { include: { product: { include: { images: true, seller: { include: { profile: true } } } } } } } });
  if (!cart) cart = await prisma.cart.create({ data: { userId }, include: { items: { include: { product: { include: { images: true, seller: { include: { profile: true } } } } } } } });
  let subtotal = new Prisma.Decimal(0);
  for (const item of cart.items) subtotal = subtotal.plus(item.product.pricePkr.mul(item.quantity));
  return { ...cart, subtotalPkr: subtotal.toFixed(2), count: cart.items.reduce((sum, item) => sum + Number(item.quantity), 0),
    items: cart.items.map((item) => ({ ...item, quantity: item.quantity.toString(), product: { ...item.product, pricePkr: item.product.pricePkr.toString(), stock: item.product.stock.toString() } })) };
}

cartRouter.get("/", async (req, res) => {
  res.json({ success: true, data: await getCart(req.auth!.userId), message: "Cart retrieved" });
});

cartRouter.post("/items", async (req, res) => {
  const input = z.object({ productId: z.string().min(1), quantity: z.coerce.number().positive().finite() }).parse(req.body);
  const product = await prisma.product.findUnique({ where: { id: input.productId } });
  if (!product || !product.active) throw new AppError(404, "PRODUCT_NOT_FOUND", "Product not found");
  if (input.quantity > Number(product.stock)) throw new AppError(400, "INSUFFICIENT_STOCK", "Quantity exceeds available stock");
  const cart = await prisma.cart.upsert({ where: { userId: req.auth!.userId }, create: { userId: req.auth!.userId }, update: {} });
  await prisma.cartItem.upsert({
    where: { cartId_productId: { cartId: cart.id, productId: product.id } },
    create: { cartId: cart.id, productId: product.id, quantity: new Prisma.Decimal(input.quantity) },
    update: { quantity: new Prisma.Decimal(input.quantity) },
  });
  res.status(201).json({ success: true, data: await getCart(req.auth!.userId), message: "Cart updated" });
});

cartRouter.patch("/items/:id", async (req, res) => {
  const input = z.object({ quantity: z.coerce.number().positive().finite() }).parse(req.body);
  const cart = await prisma.cart.findUnique({ where: { userId: req.auth!.userId } });
  const item = cart ? await prisma.cartItem.findFirst({ where: { id: req.params.id, cartId: cart.id }, include: { product: true } }) : null;
  if (!item) throw new AppError(404, "CART_ITEM_NOT_FOUND", "Cart item not found");
  if (input.quantity > Number(item.product.stock)) throw new AppError(400, "INSUFFICIENT_STOCK", "Quantity exceeds available stock");
  await prisma.cartItem.update({ where: { id: item.id }, data: { quantity: new Prisma.Decimal(input.quantity) } });
  res.json({ success: true, data: await getCart(req.auth!.userId), message: "Cart quantity updated" });
});

cartRouter.delete("/items/:id", async (req, res) => {
  const cart = await prisma.cart.findUnique({ where: { userId: req.auth!.userId } });
  if (!cart) throw new AppError(404, "CART_NOT_FOUND", "Cart not found");
  await prisma.cartItem.deleteMany({ where: { id: req.params.id, cartId: cart.id } });
  res.json({ success: true, data: await getCart(req.auth!.userId), message: "Cart item removed" });
});

cartRouter.delete("/", async (req, res) => {
  const cart = await prisma.cart.findUnique({ where: { userId: req.auth!.userId } });
  if (cart) await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  res.json({ success: true, data: await getCart(req.auth!.userId), message: "Cart cleared" });
});
