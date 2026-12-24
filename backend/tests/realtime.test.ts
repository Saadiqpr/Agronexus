import "./database";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { createApp } from "../src/app";
import { prisma } from "../src/config/prisma";

const app = createApp();
const buyer = request.agent(app);
const seller = request.agent(app);
const outsider = request.agent(app);
const users: string[] = [];
let conversationId = "";

beforeAll(async () => {
  for (const [agent, role, name] of [
    [buyer, "BUYER", "Realtime Buyer"],
    [seller, "FARMER", "Realtime Seller"],
    [outsider, "BUYER", "Realtime Outsider"],
  ] as const) {
    const email = `${randomUUID()}@test.local`;
    const registered = await agent.post("/api/v1/auth/register").send({ fullName: name, email, password: "StrongPassword2", role, city: "Lahore" }).expect(201);
    users.push(registered.body.data.id);
    await agent.post("/api/v1/auth/login").send({ email, password: "StrongPassword2" }).expect(200);
  }
}, 30000);

afterAll(async () => {
  await prisma.notification.deleteMany({ where: { userId: { in: users } } });
  await prisma.message.deleteMany({ where: { senderId: { in: users } } });
  await prisma.conversation.deleteMany({ where: { participants: { some: { userId: { in: users } } } } });
  await prisma.user.deleteMany({ where: { id: { in: users } } });
  await prisma.$disconnect();
});

test("members can create and use a conversation", async () => {
  const response = await buyer.post("/api/v1/messages/conversations").send({ userId: users[1] }).expect(201);
  conversationId = response.body.data.id;
  await buyer.post(`/api/v1/messages/conversations/${conversationId}/messages`).send({ body: "Hello, seller" }).expect(201);
  await seller.get(`/api/v1/messages/conversations/${conversationId}/messages`).expect(200);
  const history = await buyer.get(`/api/v1/messages/conversations/${conversationId}/messages`).expect(200);
  expect(history.body.data[0].body).toBe("Hello, seller");
});

test("unauthorized conversation access is rejected", async () => {
  await outsider.get(`/api/v1/messages/conversations/${conversationId}/messages`).expect(403);
  await outsider.post(`/api/v1/messages/conversations/${conversationId}/messages`).send({ body: "Not allowed" }).expect(403);
});

test("notification ownership and read status", async () => {
  const notifications = await seller.get("/api/v1/notifications").expect(200);
  expect(notifications.body.data.every((item: { userId: string }) => item.userId === users[1])).toBe(true);
  await seller.post("/api/v1/notifications/read-all").expect(200);
  const updated = await seller.get("/api/v1/notifications").expect(200);
  expect(updated.body.data.every((item: { readAt: string | null }) => item.readAt !== null)).toBe(true);
});
