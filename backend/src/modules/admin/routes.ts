import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/prisma";
import { requireAuth, requireRole } from "../../middleware/auth";
import { AppError } from "../../errors/AppError";

export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole("ADMIN"));

async function audit(actorId:string,action:string,entityType:string,entityId:string,details?:unknown){
 await prisma.auditLog.create({data:{actorId,action,entityType,entityId,metadata:details as object}});
}

adminRouter.get("/overview", async (_req,res)=>{
 const [users,farmers,buyers,experts,pendingExperts,farms,products,orders,completedOrders,activeAuctions,completedAuctions,posts,completedSales] = await Promise.all([
  prisma.user.count(),prisma.user.count({where:{role:"FARMER"}}),prisma.user.count({where:{role:"BUYER"}}),prisma.user.count({where:{role:"EXPERT"}}),
  prisma.expertProfile.count({where:{verificationStatus:"PENDING"}}),prisma.farm.count(),prisma.product.count(),prisma.order.count(),prisma.order.count({where:{status:"DELIVERED"}}),
  prisma.auction.count({where:{status:"LIVE"}},),prisma.auction.count({where:{status:"COMPLETED"}}),prisma.post.count(),
  prisma.order.aggregate({where:{status:"DELIVERED"},_sum:{subtotalPkr:true}})
 ]);
 res.json({success:true,data:{users,farmers,buyers,experts,pendingExperts,farms,products,orders,completedOrders,activeAuctions,completedAuctions,posts,completedSales:completedSales._sum.subtotalPkr?.toString()||"0"},message:"Admin overview retrieved"});
});

adminRouter.get("/users", async (req,res)=>{
 const role=typeof req.query.role==="string"?req.query.role:undefined;
 const search=typeof req.query.search==="string"?req.query.search:"";
 const users=await prisma.user.findMany({where:{...(role?{role:role as never}:{}),...(search?{OR:[{email:{contains:search}}, {profile:{is:{fullName:{contains:search}}}}]}:{})},include:{profile:true,expertProfile:true},take:100,orderBy:{createdAt:"desc"}});
 res.json({success:true,data:users.map(u=>({id:u.id,email:u.email,role:u.role,status:u.status,createdAt:u.createdAt,profile:u.profile,expertProfile:u.expertProfile})),message:"Users retrieved"});
});

adminRouter.patch("/users/:id/status", async (req,res)=>{
 const input=z.object({status:z.enum(["ACTIVE","SUSPENDED"])}).parse(req.body);
 if(req.params.id===req.auth!.userId)throw new AppError(400,"INVALID_ACTION","You cannot change the current administrator status");
 const target=await prisma.user.findUnique({where:{id:req.params.id}});
 if(!target)throw new AppError(404,"USER_NOT_FOUND","User not found");
 if(target.role==="ADMIN"&&input.status==="SUSPENDED"){
  const activeAdmins=await prisma.user.count({where:{role:"ADMIN",status:"ACTIVE",id:{not:target.id}}});
  if(activeAdmins===0)throw new AppError(400,"INVALID_ACTION","Preserve at least one active administrator");
 }
 const updated=await prisma.user.update({where:{id:target.id},data:{status:input.status}});
 await audit(req.auth!.userId,"ACCOUNT_STATUS_CHANGED","User",target.id,{status:input.status});
 res.json({success:true,data:{id:updated.id,status:updated.status},message:"Account status updated"});
});

adminRouter.get("/experts/pending", async (_req,res)=>{
 const experts=await prisma.expertProfile.findMany({where:{verificationStatus:"PENDING"},include:{user:{select:{id:true,email:true,profile:true,status:true}}}});
 res.json({success:true,data:experts,message:"Pending experts retrieved"});
});

adminRouter.patch("/experts/:userId", async (req,res)=>{
 const input=z.object({verificationStatus:z.enum(["VERIFIED","REJECTED"]),rejectionReason:z.string().trim().max(500).optional()}).parse(req.body);
 const expert=await prisma.expertProfile.findUnique({where:{userId:req.params.userId}});
 if(!expert)throw new AppError(404,"EXPERT_NOT_FOUND","Expert profile not found");
 const updated=await prisma.expertProfile.update({where:{id:expert.id},data:{verificationStatus:input.verificationStatus}});
 await prisma.notification.create({data:{userId:expert.userId,type:"SYSTEM",title:"Expert verification updated",message:`Your expert profile was ${input.verificationStatus.toLowerCase()}`}});
 await audit(req.auth!.userId,"EXPERT_VERIFICATION_UPDATED","ExpertProfile",expert.id,{verificationStatus:input.verificationStatus,rejectionReason:input.rejectionReason});
 res.json({success:true,data:updated,message:"Expert verification updated"});
});

adminRouter.patch("/posts/:id/moderate", async (req,res)=>{
 const input=z.object({hidden:z.boolean()}).parse(req.body);
 await prisma.post.update({where:{id:req.params.id},data:{hidden:input.hidden}});
 await audit(req.auth!.userId,"POST_MODERATION","Post",req.params.id,{hidden:input.hidden});
 res.json({success:true,data:{},message:"Post moderation updated"});
});

adminRouter.get("/products", async (req,res)=>{
 const search=typeof req.query.search==="string"?req.query.search:"";
 const products=await prisma.product.findMany({where:search?{OR:[{name:{contains:search}},{description:{contains:search}}]}:{},include:{category:true,seller:{select:{id:true,email:true,profile:{select:{fullName:true}}}}},take:100,orderBy:{createdAt:"desc"}});
 res.json({success:true,data:products.map(p=>({...p,pricePkr:p.pricePkr.toString(),stock:p.stock.toString()})),message:"Products retrieved"});
});

adminRouter.patch("/products/:id", async (req,res)=>{
 const input=z.object({active:z.boolean()}).parse(req.body);
 const product=await prisma.product.update({where:{id:req.params.id},data:{active:input.active}});
 await audit(req.auth!.userId,"PRODUCT_MODERATION","Product",product.id,{active:input.active});
 res.json({success:true,data:{id:product.id,active:product.active},message:"Product updated"});
});

adminRouter.get("/orders", async (req,res)=>{
 const status=typeof req.query.status==="string"?req.query.status:undefined;
 const orders=await prisma.order.findMany({where:status?{status:status as never}:{},include:{buyer:{select:{id:true,email:true,profile:{select:{fullName:true}}}},items:{include:{product:{select:{id:true,name:true,weightUnit:true,sellerId:true}}}},invoice:true},take:100,orderBy:{createdAt:"desc"}});
 res.json({success:true,data:orders.map(o=>({...o,subtotalPkr:o.subtotalPkr.toString()})),message:"Orders retrieved"});
});

adminRouter.get("/auctions", async (req,res)=>{
 const status=typeof req.query.status==="string"?req.query.status:undefined;
 const auctions=await prisma.auction.findMany({where:status?{status:status as never}:{},include:{product:{select:{id:true,name:true,images:true}},farmer:{select:{id:true,profile:{select:{fullName:true}}}},bids:{take:20,orderBy:{amountPkr:"desc"},include:{bidder:{select:{id:true,profile:{select:{fullName:true}}}}}}},take:100,orderBy:{createdAt:"desc"}});
 res.json({success:true,data:auctions.map(a=>({...a,currentBidPkr:a.currentBidPkr.toString(),startingBidPkr:a.startingBidPkr.toString(),quantity:a.quantity.toString()})),message:"Auctions retrieved"});
});

adminRouter.get("/community", async (_req,res)=>{
 const posts=await prisma.post.findMany({include:{author:{select:{id:true,email:true,profile:{select:{fullName:true}}}},comments:true,likes:true},take:100,orderBy:{createdAt:"desc"}});
 res.json({success:true,data:posts,message:"Community posts retrieved"});
});

adminRouter.get("/market-prices", async (_req,res)=>{
 const prices=await prisma.marketPrice.findMany({take:100,orderBy:{observedAt:"desc"}});
 res.json({success:true,data:prices.map(p=>({...p,pricePkrPerKg:p.pricePkrPerKg.toString()})),message:"Market prices retrieved"});
});

adminRouter.get("/audit-logs", async (_req,res)=>{
 const logs=await prisma.auditLog.findMany({include:{actor:{select:{id:true,email:true,profile:{select:{fullName:true}}}}},take:100,orderBy:{createdAt:"desc"}});
 res.json({success:true,data:logs,message:"Audit logs retrieved"});
});
