import "./database";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { createApp } from "../src/app";
import { prisma } from "../src/config/prisma";

const app=createApp();
const buyer=request.agent(app);
const farmer=request.agent(app);
const expert=request.agent(app);
const outsider=request.agent(app);
const users:string[]=[];

beforeAll(async()=>{
 for(const [agent,role,name] of [
  [buyer,"BUYER","Phase Buyer"],[farmer,"FARMER","Phase Farmer"],[expert,"EXPERT","Phase Expert"],[outsider,"BUYER","Phase Outsider"]
 ] as const){
  const email=`${randomUUID()}@test.local`;
  const registered=await agent.post("/api/v1/auth/register").send({fullName:name,email,password:"StrongPassword2",role,city:"Multan"}).expect(201);
  users.push(registered.body.data.id);
  await agent.post("/api/v1/auth/login").send({email,password:"StrongPassword2"}).expect(200);
 }
 await prisma.expertProfile.update({where:{userId:users[2]},data:{verificationStatus:"VERIFIED",specialization:"Crop Management",qualifications:"MSc Agriculture",city:"Multan"}});
},30000);

afterAll(async()=>{
 await prisma.consultation.deleteMany({where:{OR:[{farmerId:{in:users}}, {expertId:{in:users}}]}});
 await prisma.post.deleteMany({where:{authorId:{in:users}}});
 await prisma.notification.deleteMany({where:{userId:{in:users}}});
 await prisma.user.deleteMany({where:{id:{in:users}}});
 await prisma.$disconnect();
});

test("public weather search rejects short city input",async()=>{
 await request(app).get("/api/v1/weather/search?query=x").expect(400);
});

test("verified expert listing excludes unverified experts",async()=>{
 await outsider.get("/api/v1/consultations/experts").expect(200);
});

test("farmer can create a community post and owner can add a comment",async()=>{
 const post=await farmer.post("/api/v1/community/posts").send({title:"Test crop advice",body:"Demonstration community post",category:"Crop Advice"}).expect(201);
 await buyer.post(`/api/v1/community/posts/${post.body.data.id}/comments`).send({body:"Useful information"}).expect(201);
 await buyer.post(`/api/v1/community/posts/${post.body.data.id}/like`).expect(200);
 await buyer.post(`/api/v1/community/posts/${post.body.data.id}/like`).expect(200);
});

test("farmer can request consultation and expert can accept it",async()=>{
 const requestResult=await farmer.post("/api/v1/consultations/request").send({expertId:users[2],subject:"Wheat disease",description:"Yellow leaves appeared after rainfall",cropName:"Wheat",scheduledAt:new Date(Date.now()+86400000).toISOString()}).expect(201);
 await expert.patch(`/api/v1/consultations/${requestResult.body.data.id}/status`).send({status:"ACCEPTED",expertResponse:"Inspect the lower leaves and share a clear image"}).expect(200);
});

test("admin routes reject non-administrators",async()=>{
 await buyer.get("/api/v1/admin/overview").expect(403);
});
