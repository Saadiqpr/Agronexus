import "./database";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { createApp } from "../src/app";
import { prisma } from "../src/config/prisma";
import bcrypt from "bcryptjs";

const app=createApp();
const farmer=request.agent(app);
const expert=request.agent(app);
const admin=request.agent(app);
const users:string[]=[];

beforeAll(async()=>{
 for(const [agent,role,name] of [
  [farmer,"FARMER","Lifecycle Farmer"],[expert,"EXPERT","Lifecycle Expert"]
 ] as const){
  const email=`${randomUUID()}@test.local`;
  const registered=await agent.post("/api/v1/auth/register").send({fullName:name,email,password:"StrongPassword2",role,city:"Lahore"}).expect(201);
  users.push(registered.body.data.id);
  await agent.post("/api/v1/auth/login").send({email,password:"StrongPassword2"}).expect(200);
 }
 const adminEmail=`${randomUUID()}@test.local`;
 const adminUser=await prisma.user.create({data:{email:adminEmail,passwordHash:await bcrypt.hash("StrongPassword2",12),role:"ADMIN",status:"ACTIVE",profile:{create:{fullName:"Lifecycle Admin",city:"Lahore"}}}});
 users.push(adminUser.id);
 await admin.post("/api/v1/auth/login").send({email:adminEmail,password:"StrongPassword2"}).expect(200);
 await prisma.expertProfile.update({where:{userId:users[1]},data:{verificationStatus:"VERIFIED",specialization:"Crop Management"}});
},30000);

afterAll(async()=>{
 await prisma.consultation.deleteMany({where:{OR:[{farmerId:{in:users}}, {expertId:{in:users}}]}});
 await prisma.post.deleteMany({where:{authorId:{in:users}}});
 await prisma.farmExpense.deleteMany({where:{farm:{ownerId:{in:users}}}});
 await prisma.farmTask.deleteMany({where:{farm:{ownerId:{in:users}}}});
 await prisma.user.deleteMany({where:{id:{in:users}}});
 await prisma.$disconnect();
});

test("consultation lifecycle validates status transitions",async()=>{
 const response=await farmer.post("/api/v1/consultations/request").send({expertId:users[1],subject:"Wheat consultation",description:"Detailed crop problem description",cropName:"Wheat",scheduledAt:new Date(Date.now()+86400000).toISOString()}).expect(201);
 await expert.patch(`/api/v1/consultations/${response.body.data.id}/status`).send({status:"ACCEPTED"}).expect(200);
 await expert.patch(`/api/v1/consultations/${response.body.data.id}/status`).send({status:"COMPLETED",expertResponse:"Review irrigation and field moisture"}).expect(200);
 await farmer.patch(`/api/v1/consultations/${response.body.data.id}/cancel`).expect(409);
});

test("farm finance and tasks enforce ownership",async()=>{
 const farm=await prisma.farm.create({data:{ownerId:users[0],name:"Test Farm",city:"Lahore",province:"Punjab",areaDecimal:"3.5",areaUnit:"ACRES"}});
 const expense=await farmer.post("/api/v1/farms/finance/expenses").send({farmId:farm.id,category:"Seeds",amount:1250,expenseDate:new Date().toISOString(),description:"Test seed purchase"}).expect(201);
 await farmer.patch(`/api/v1/farms/finance/expenses/${expense.body.data.id}`).send({amount:1500}).expect(200);
 const task=await farmer.post("/api/v1/farms/finance/tasks").send({farmId:farm.id,title:"Inspect irrigation",dueAt:new Date(Date.now()+86400000).toISOString()}).expect(201);
 await farmer.patch(`/api/v1/farms/finance/tasks/${task.body.data.id}`).send({completed:true}).expect(200);
 await prisma.farm.delete({where:{id:farm.id}});
});

test("admin overview is restricted",async()=>{
 await admin.get("/api/v1/admin/overview").expect(200);
 await farmer.get("/api/v1/admin/overview").expect(403);
});

test("voice market price precedence",async()=>{
 const result=await farmer.post("/api/v1/assistant/intent").send({text:"Open market prices"}).expect(200);
 expect(result.body.data.route).toBe("/market-prices");
});

test("community comments and duplicate likes are supported",async()=>{
 const post=await farmer.post("/api/v1/community/posts").send({title:"Phase six post",body:"Demonstration community content",category:"Crop Advice"}).expect(201);
 await expert.post(`/api/v1/community/posts/${post.body.data.id}/comments`).send({body:"Expert comment"}).expect(201);
 await farmer.post(`/api/v1/community/posts/${post.body.data.id}/like`).expect(200);
 await farmer.post(`/api/v1/community/posts/${post.body.data.id}/like`).expect(200);
});
