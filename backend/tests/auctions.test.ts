import "./database";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { createApp } from "../src/app";
import { prisma } from "../src/config/prisma";

const app = createApp();
const farmer = request.agent(app);
const buyer = request.agent(app);
const otherBuyer = request.agent(app);
const ids = { users: [] as string[], products: [] as string[], auctions: [] as string[] };

beforeAll(async () => {
  for (const [agent, role, email] of [
    [farmer, "FARMER", `farmer-${randomUUID()}@test.local`],
    [buyer, "BUYER", `buyer-${randomUUID()}@test.local`],
    [otherBuyer, "BUYER", `buyer2-${randomUUID()}@test.local`],
  ] as const) {
    const registered = await agent.post("/api/v1/auth/register").send({
      fullName: role === "FARMER" ? "Auction Farmer" : "Auction Buyer",
      email,
      password: "StrongPassword2",
      role,
      city: "Multan",
    }).expect(201);
    ids.users.push(registered.body.data.id);
    await agent.post("/api/v1/auth/login").send({ email, password: "StrongPassword2" }).expect(200);
  }
}, 30000);

afterAll(async () => {
  await prisma.auction.deleteMany({ where: { id: { in: ids.auctions } } });
  await prisma.product.deleteMany({ where: { id: { in: ids.products } } });
  await prisma.user.deleteMany({ where: { id: { in: ids.users } } });
  await prisma.$disconnect();
});

test("farmer creates and reserves an auction", async () => {
  const category = await prisma.category.upsert({
    where: { name: "Auction Test Crops" },
    update: {},
    create: { name: "Auction Test Crops", slug: "auction-test-crops" },
  });
  const farmerUser = await prisma.user.findUnique({ where: { id: ids.users[0] } });
  const product = await prisma.product.create({
    data: {
      sellerId: farmerUser!.id,
      categoryId: category.id,
      name: "Test Wheat",
      description: "Test wheat auction listing",
      pricePkr: "100",
      stock: "10",
      weightUnit: "KG",
      city: "Multan",
      province: "Punjab",
    },
  });
  ids.products.push(product.id);
  const response = await farmer.post("/api/v1/auctions").send({
    title: "Test Wheat Auction",
    productId: product.id,
    description: "Short-duration wheat auction",
    quantity: 2,
    startingBidPkr: 100,
    minimumIncrementPkr: 10,
    city: "Multan",
    startsAt: new Date().toISOString(),
    endsAt: new Date(Date.now() + 120000).toISOString(),
  }).expect(201);
  ids.auctions.push(response.body.data.id);
  const updated = await prisma.product.findUnique({ where: { id: product.id } });
  expect(updated?.reservedStock.toString()).toBe("2");
});

test("auction rejects invalid duration", async () => {
  const product = await prisma.product.findUnique({ where: { id: ids.products[0] } });
  await farmer.post("/api/v1/auctions").send({
    title: "Invalid Auction",
    productId: product!.id,
    description: "This auction should be rejected",
    quantity: 1,
    startingBidPkr: 100,
    minimumIncrementPkr: 10,
    city: "Multan",
    startsAt: new Date().toISOString(),
    endsAt: new Date(Date.now() + 30000).toISOString(),
  }).expect(400);
});

test("buyer bidding and self-bidding permissions", async () => {
  const auction = await prisma.auction.findUnique({ where: { id: ids.auctions[0] } });
  await auction?.id;
  await farmer.post(`/api/v1/auctions/${auction!.id}/bid`).send({ amountPkr: 120 }).expect(403);
});

test("valid buyer bid and minimum increment", async () => {
  const auction = await prisma.auction.findUnique({ where: { id: ids.auctions[0] } });
  await buyer.post(`/api/v1/auctions/${auction!.id}/bid`).send({ amountPkr: 109 }).expect(400);
  await buyer.post(`/api/v1/auctions/${auction!.id}/bid`).send({ amountPkr: 110 }).expect(201);
  await otherBuyer.post(`/api/v1/auctions/${auction!.id}/bid`).send({ amountPkr: 120 }).expect(201);
});

test("concurrent competing bids cannot bypass the increment", async () => {
  const auction = await prisma.auction.findUnique({ where: { id: ids.auctions[0] } });
  if (!auction) throw new Error("Auction missing");
  const competing = await Promise.allSettled([
    buyer.post(`/api/v1/auctions/${auction.id}/bid`).send({ amountPkr: 130 }),
    otherBuyer.post(`/api/v1/auctions/${auction.id}/bid`).send({ amountPkr: 130 }),
  ]);
  const successes = competing.filter((result) => result.status === "fulfilled" && result.value.status === 201).length;
  expect(successes).toBeLessThanOrEqual(1);
  await buyer.post(`/api/v1/auctions/${auction.id}/bid`).send({ amountPkr: 125 }).expect(400);
});
