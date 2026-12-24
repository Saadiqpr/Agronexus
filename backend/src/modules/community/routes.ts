import { Router } from "express";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { prisma } from "../../config/prisma";
import { requireAuth } from "../../middleware/auth";
import { AppError } from "../../errors/AppError";

export const communityRouter = Router();
const uploadDir = path.resolve(process.cwd(),"uploads");
fs.mkdirSync(uploadDir,{recursive:true});
const upload=multer({dest:uploadDir,limits:{fileSize:5*1024*1024},fileFilter:(req,file,callback)=>callback(null,["image/jpeg","image/png","image/webp"].includes(file.mimetype))});

communityRouter.get("/posts", async (req,res)=>{
 const search=typeof req.query.search==="string"?req.query.search.trim(): "";
 const posts=await prisma.post.findMany({where:{hidden:false,...(search?{OR:[{title:{contains:search}},{body:{contains:search}}]}:{})},include:{author:{select:{id:true,role:true,profile:{select:{fullName:true}},expertProfile:{select:{verificationStatus:true}}}},comments:{include:{author:{select:{id:true,profile:{select:{fullName:true}}}}}},likes:true},orderBy:{createdAt:"desc"},take:50});
 res.json({success:true,data:posts,message:"Community posts retrieved"});
});

communityRouter.use(requireAuth);
communityRouter.post("/posts", upload.single("image"), async (req,res)=>{
 const input=z.object({title:z.string().trim().min(3).max(160),body:z.string().trim().min(3).max(5000),category:z.enum(["General Discussion","Crop Advice","Disease and Pests","Irrigation","Market Discussion","Farming Techniques"]).default("General Discussion")}).parse(req.body);
 let imageUrl;
 if(req.file){const ext=path.extname(req.file.originalname).toLowerCase();if(![".jpg",".jpeg",".png",".webp"].includes(ext)){fs.unlinkSync(req.file.path);throw new AppError(400,"INVALID_IMAGE","Only JPEG, PNG and WebP images are allowed")}const filename=`${crypto.randomUUID()}${ext}`;fs.renameSync(req.file.path,path.join(uploadDir,filename));imageUrl=`/uploads/${filename}`;}
 const post=await prisma.post.create({data:{authorId:req.auth!.userId,title:input.title,body:input.body,category:input.category,imageUrl}});
 res.status(201).json({success:true,data:post,message:"Post created"});
});

communityRouter.post("/posts/:id/comments", async (req,res)=>{
 const input=z.object({body:z.string().trim().min(1).max(2000)}).parse(req.body);
 const post=await prisma.post.findUnique({where:{id:req.params.id}});
 if(!post||post.hidden)throw new AppError(404,"POST_NOT_FOUND","Post not found");
 const comment=await prisma.comment.create({data:{postId:post.id,authorId:req.auth!.userId,body:input.body}});
 if(post.authorId!==req.auth!.userId)await prisma.notification.create({data:{userId:post.authorId,type:"COMMUNITY",title:"New comment",message:`A comment was added to ${post.title}`}});
 res.status(201).json({success:true,data:comment,message:"Comment added"});
});

communityRouter.post("/posts/:id/like", async (req,res)=>{
 await prisma.like.create({data:{postId:req.params.id,userId:req.auth!.userId}}).catch(()=>undefined);
 res.json({success:true,data:{},message:"Post liked"});
});
communityRouter.delete("/posts/:id/like", async (req,res)=>{
 await prisma.like.deleteMany({where:{postId:req.params.id,userId:req.auth!.userId}});
 res.json({success:true,data:{},message:"Post unliked"});
});

communityRouter.patch("/posts/:id", upload.single("image"), async (req,res)=>{
 const input=z.object({title:z.string().trim().min(3).max(160).optional(),body:z.string().trim().min(3).max(5000).optional(),category:z.enum(["General Discussion","Crop Advice","Disease and Pests","Irrigation","Market Discussion","Farming Techniques"]).optional()}).parse(req.body);
 const post=await prisma.post.findUnique({where:{id:String(req.params.id)}});
 if(!post||post.authorId!==req.auth!.userId)throw new AppError(404,"POST_NOT_FOUND","Post not found");
 const updated=await prisma.post.update({where:{id:post.id},data:input});
 res.json({success:true,data:updated,message:"Post updated"});
});

communityRouter.delete("/posts/:id", async (req,res)=>{
 const post=await prisma.post.findUnique({where:{id:String(req.params.id)}});
 if(!post||post.authorId!==req.auth!.userId)throw new AppError(404,"POST_NOT_FOUND","Post not found");
 await prisma.post.delete({where:{id:post.id}});
 res.json({success:true,data:{},message:"Post deleted"});
});

communityRouter.delete("/comments/:id", async (req,res)=>{
 const comment=await prisma.comment.findUnique({where:{id:String(req.params.id)}});
 if(!comment||comment.authorId!==req.auth!.userId)throw new AppError(404,"COMMENT_NOT_FOUND","Comment not found");
 await prisma.comment.delete({where:{id:comment.id}});
 res.json({success:true,data:{},message:"Comment deleted"});
});

communityRouter.post("/posts/:id/report", async (req,res)=>{
 const input=z.object({reason:z.string().trim().min(3).max(500)}).parse(req.body);
 await prisma.post.update({where:{id:String(req.params.id)},data:{reported:true}});
 await prisma.auditLog.create({data:{actorId:req.auth!.userId,action:"POST_REPORTED",entityType:"Post",entityId:String(req.params.id),metadata:{reason:input.reason}}});
 res.json({success:true,data:{},message:"Post reported"});
});
