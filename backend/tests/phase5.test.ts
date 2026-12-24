import "./database";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { createApp } from "../src/app";
import { prisma } from "../src/config/prisma";

const app=createApp();
const farmer=request.agent(app);
const other=request.agent(app);
const users:string[]=[];

beforeAll(async()=>{
 for(const [agent,name] of [[farmer,"AI Farmer"],[other,"Other Farmer"]] as const){
  const email=`${randomUUID()}@test.local`;
  const registered=await agent.post("/api/v1/auth/register").send({fullName:name,email,password:"StrongPassword2",role:"FARMER",city:"Lahore"}).expect(201);
  users.push(registered.body.data.id);
  await agent.post("/api/v1/auth/login").send({email,password:"StrongPassword2"}).expect(200);
 }
},30000);

afterAll(async()=>{
 await prisma.diseaseReport.deleteMany({where:{userId:{in:users}}});
 await prisma.user.deleteMany({where:{id:{in:users}}});
 await prisma.$disconnect();
});

test("disease supported-crops endpoint is available or reports service unavailable",async()=>{
 const response=await farmer.get("/api/v1/disease/supported-crops");
 expect([200,503]).toContain(response.status);
});

test("disease reports require authentication",async()=>{
 await request(app).get("/api/v1/disease/history").expect(401);
});

test("disease reports enforce ownership",async()=>{
 const report=await prisma.diseaseReport.create({data:{userId:users[0],imageUrl:"/uploads/disease/test.jpg",prediction:"Tomato_healthy",cropName:"Tomato",diseaseName:"Healthy",confidence:.95,status:"healthy"}});
 await other.get(`/api/v1/disease/${report.id}`).expect(404);
 await farmer.get(`/api/v1/disease/${report.id}`).expect(200);
 await farmer.delete(`/api/v1/disease/${report.id}`).expect(200);
});
