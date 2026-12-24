import "./database";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { createApp } from "../src/app";
import { prisma } from "../src/config/prisma";
import bcrypt from "bcryptjs";

const app=createApp();
const accounts={
  farmer:request.agent(app),
  buyer:request.agent(app),
  expert:request.agent(app),
  admin:request.agent(app),
};
const users:string[]=[];

beforeAll(async()=>{
 for(const [key,role] of [["farmer","FARMER"],["buyer","BUYER"],["expert","EXPERT"]] as const){
    const email=`${randomUUID()}@test.local`;
    const passwordHash=await bcrypt.hash("StrongPassword2",12);
    const user=await prisma.user.create({data:{email,passwordHash,role,status:"ACTIVE",profile:{create:{fullName:key+" Dashboard",city:"Lahore"}}}});
    users.push(user.id);
    await accounts[key].post("/api/v1/auth/login").send({email,password:"StrongPassword2"}).expect(200);
  }
  const email=`${randomUUID()}@test.local`;
  const admin=await prisma.user.create({data:{email,passwordHash:await bcrypt.hash("StrongPassword2",12),role:"ADMIN",status:"ACTIVE",profile:{create:{fullName:"Dashboard Admin",city:"Lahore"}}}});
  users.push(admin.id);
  await accounts.admin.post("/api/v1/auth/login").send({email,password:"StrongPassword2"}).expect(200);
  await prisma.expertProfile.create({data:{userId:users[2],specialization:"Crop Management",verificationStatus:"VERIFIED"}});
},30000);

afterAll(async()=>{
 await prisma.expertProfile.deleteMany({where:{userId:users[2]}});
 await prisma.user.deleteMany({where:{id:{in:users}}});
 await prisma.$disconnect();
});

test("dashboard overview is unauthenticated before app health",async()=>{
 await request(app).get("/api/v1/dashboard/overview").expect(401);
});
test("farmer dashboard overview returns 200",async()=>{await accounts.farmer.get("/api/v1/dashboard/overview").expect(200)});
test("buyer dashboard overview returns 200",async()=>{await accounts.buyer.get("/api/v1/dashboard/overview").expect(200)});
test("expert dashboard overview returns 200",async()=>{await accounts.expert.get("/api/v1/dashboard/overview").expect(200)});
test("admin dashboard overview returns 200",async()=>{await accounts.admin.get("/api/v1/dashboard/overview").expect(200)});
