import { Router, Request, Response } from "express";
import { requireAuth, requireRole } from "../../middleware/auth";
import * as farms from "./service";
import { z } from "zod";
import { prisma } from "../../config/prisma";
import { AppError } from "../../errors/AppError";
import { Prisma } from "@prisma/client";

export const farmsRouter = Router();
farmsRouter.use(requireAuth, requireRole("FARMER"));

async function overview(req: Request, res: Response) {
  res.json({ success: true, data: await farms.list(req.auth!.userId), message: "Farm overview" });
}
farmsRouter.get("/", overview);
farmsRouter.post("/", async (req,res) => {
  await farms.save(req.auth!.userId, req.body);
  await overview(req,res.status(201));
});
farmsRouter.put("/:id", async (req,res) => {
  await farms.save(req.auth!.userId, req.body, req.params.id);
  await overview(req,res);
});
farmsRouter.delete("/:id", async (req,res) => {
  await farms.remove(req.auth!.userId, req.params.id);
  await overview(req,res);
});
farmsRouter.post("/:id/crops", async (req,res) => {
  await farms.addCrop(req.auth!.userId, req.params.id, req.body);
  await overview(req,res.status(201));
});
farmsRouter.put("/:id/crops/:crop", async (req,res) => {
  await farms.changeCrop(req.auth!.userId, req.params.id, req.params.crop, req.body ?? null);
  await overview(req,res);
});
farmsRouter.delete("/:id/crops/:crop", async (req,res) => {
  await farms.changeCrop(req.auth!.userId, req.params.id, req.params.crop);
  await overview(req,res);
});

farmsRouter.get("/finance/summary", async (req,res)=>{
  const farmOwner=await prisma.farm.findMany({where:{ownerId:req.auth!.userId},select:{id:true}});
  const farmIds=farmOwner.map(f=>f.id);
  const expenses=await prisma.farmExpense.findMany({where:{farmId:{in:farmIds}},orderBy:{expenseDate:"desc"}});
  const totalExpenses=expenses.reduce((sum,e)=>sum+Number(e.amount),0);
  const categories=expenses.reduce<Record<string,number>>((out,e)=>{out[e.description.split(":")[0]||"Miscellaneous"]=(out[e.description.split(":")[0]||"Miscellaneous"]||0)+Number(e.amount);return out},{});
  const soldOrders=await prisma.order.findMany({where:{status:"DELIVERED",items:{some:{product:{sellerId:req.auth!.userId}}}},include:{items:{include:{product:true}}}});
  const revenue=soldOrders.reduce((sum,o)=>sum+o.items.filter(i=>i.product.sellerId===req.auth!.userId).reduce((s,i)=>s+Number(i.unitPricePkr)*Number(i.quantity),0),0);
  const tasks=await prisma.farmTask.findMany({where:{farmId:{in:farmIds}},orderBy:{dueAt:"asc"}});
  res.json({success:true,data:{totalExpenses,completedSalesRevenue:revenue,netEstimate:revenue-totalExpenses,expenses:expenses.map(e=>({...e,amount:e.amount.toString()})),expenseDistribution:Object.entries(categories).map(([name,value])=>({name,value})),tasks},message:"Farm finance summary"});
});

farmsRouter.post("/finance/expenses", async (req,res)=>{
  const input=z.object({farmId:z.string().min(1),category:z.enum(["Seeds","Fertilizer","Irrigation","Labour","Equipment","Transportation","Miscellaneous"]),amount:z.coerce.number().positive(),expenseDate:z.coerce.date(),description:z.string().trim().max(500).optional()}).parse(req.body);
  const farm=await prisma.farm.findFirst({where:{id:input.farmId,ownerId:req.auth!.userId}});
  if(!farm)throw new AppError(404,"FARM_NOT_FOUND","Farm not found");
  const expense=await prisma.farmExpense.create({data:{farmId:farm.id,description:`${input.category}: ${input.description||""}`.trim(),amount:new Prisma.Decimal(input.amount),expenseDate:input.expenseDate}});
  res.status(201).json({success:true,data:{...expense,amount:expense.amount.toString()},message:"Expense recorded"});
});

farmsRouter.patch("/finance/expenses/:id", async (req,res)=>{
  const input=z.object({category:z.enum(["Seeds","Fertilizer","Irrigation","Labour","Equipment","Transportation","Miscellaneous"]).optional(),amount:z.coerce.number().positive().optional(),expenseDate:z.coerce.date().optional(),description:z.string().trim().max(500).optional()}).parse(req.body);
  const expense=await prisma.farmExpense.findUnique({where:{id:String(req.params.id)},include:{farm:true}});
  if(!expense||expense.farm.ownerId!==req.auth!.userId)throw new AppError(404,"EXPENSE_NOT_FOUND","Expense not found");
  const updated=await prisma.farmExpense.update({where:{id:expense.id},data:{...(input.amount?{amount:new Prisma.Decimal(input.amount)}:{}),...(input.expenseDate?{expenseDate:input.expenseDate}:{}),...(input.category||input.description?{description:`${input.category||expense.description.split(":")[0]}: ${input.description||expense.description.split(":").slice(1).join(":").trim()}`}:{})}});
  res.json({success:true,data:{...updated,amount:updated.amount.toString()},message:"Expense updated"});
});

farmsRouter.delete("/finance/expenses/:id", async (req,res)=>{
  const expense=await prisma.farmExpense.findUnique({where:{id:String(req.params.id)},include:{farm:true}});
  if(!expense||expense.farm.ownerId!==req.auth!.userId)throw new AppError(404,"EXPENSE_NOT_FOUND","Expense not found");
  await prisma.farmExpense.delete({where:{id:expense.id}});
  res.json({success:true,data:{},message:"Expense deleted"});
});

farmsRouter.post("/finance/tasks", async (req,res)=>{
  const input=z.object({farmId:z.string().min(1),title:z.string().trim().min(2).max(160),dueAt:z.coerce.date()}).parse(req.body);
  const farm=await prisma.farm.findFirst({where:{id:input.farmId,ownerId:req.auth!.userId}});
  if(!farm)throw new AppError(404,"FARM_NOT_FOUND","Farm not found");
  const task=await prisma.farmTask.create({data:{farmId:farm.id,title:input.title,dueAt:input.dueAt}});
  res.status(201).json({success:true,data:task,message:"Task created"});
});

farmsRouter.patch("/finance/tasks/:id", async (req,res)=>{
  const input=z.object({completed:z.boolean()}).parse(req.body);
  const task=await prisma.farmTask.findUnique({where:{id:String(req.params.id)},include:{farm:true}});
  if(!task||task.farm.ownerId!==req.auth!.userId)throw new AppError(404,"TASK_NOT_FOUND","Task not found");
  const updated=await prisma.farmTask.update({where:{id:task.id},data:{completedAt:input.completed?new Date():null}});
  res.json({success:true,data:updated,message:"Task updated"});
});
