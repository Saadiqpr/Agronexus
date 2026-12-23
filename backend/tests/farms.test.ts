import "./database";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { createApp } from "../src/app";
import { prisma } from "../src/config/prisma";

const app = createApp();
const farmer = request.agent(app);
const other = request.agent(app);
const buyer = request.agent(app);
const url = "/api/v1/farms";
const auth = "/api/v1/auth";
const account = { email: randomUUID()+"@example.test", password: randomUUID()+"A2", role:"FARMER",fullName:"Test Farmer" };
const demo = {name:"Valley",city:"Multan",province:"Punjab",areaDecimal:5.5};
const emails = [account.email, "second"+account.email, "buyer"+account.email];
beforeAll(async () => {
  for(const [i, agent] of [farmer,other,buyer].entries()){
    const data = {...account,email:emails[i],role:i===2?"BUYER":"FARMER"};
    await agent.post(auth+"/register").send(data).expect(201);
    await agent.post(auth+"/login").send(data).expect(200);
  }
},30000);
afterAll(async () => {
  await prisma.user.deleteMany({where:{email:{in:emails}}});
  await prisma.$disconnect();
});
test("database ready",async()=>{await request(app).get("/api/v1/health/ready").expect(200)});
test("anonymous access denied",async()=>{await request(app).get(url).expect(401)});
test("buyer denied",async()=>{await buyer.get(url).expect(403)});
test("no password hash",async()=>{expect((await farmer.get(auth+"/me").expect(200)).body.data.passwordHash).toBeUndefined()});
test("duplicate email",async()=>{await farmer.post(auth+"/register").send(account).expect(409)});
test.each([{role:"ADMIN"},{email:"invalid"},{password:"x"}])("invalid registration %j",async fields=>{
  await farmer.post(auth+"/register").send({...account,...fields}).expect(400);
});
test("incorrect password",async()=>{await farmer.post(auth+"/login").send({...account,password:"wrong"}).expect(401)});
test("invalid area",async()=>{await farmer.post(url).send({...demo,areaDecimal:-1}).expect(400)});
test("farm and crop lifecycle with ownership checks",async()=>{
  const id=(await farmer.post(url).send(demo).expect(201)).body.data[0].id;
  const path=url+"/"+id;
  await other.put(path).send(demo).expect(404);
  expect((await other.get(url)).body.data).toEqual([]);
  await farmer.put(path).send({...demo,name:"Chenab"}).expect(200);
  const crop={name:"Rice",status:"SOWN"};
  const item=(await farmer.post(path+"/crops").send(crop).expect(201)).body.data[0].crops[0];
  const link=path+"/crops/"+item.id;
  await other.delete(link).expect(404);
  await farmer.delete(path).expect(409);
  await farmer.put(link).send({...crop,status:"GROWING"}).expect(200);
  expect((await farmer.get(url)).body.data[0].crops[0].status).toBe("GROWING");
  await farmer.delete(link).expect(200);
  await farmer.delete(path).expect(200);
});
test("refresh and logout",async()=>{
  await other.post(auth+"/refresh").expect(200);
  await other.post(auth+"/logout").expect(200);
  await other.get(auth+"/me").expect(401);
  await other.post(auth+"/refresh").expect(401);
});
