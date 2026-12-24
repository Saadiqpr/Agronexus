import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/prisma";
import { requireAuth } from "../../middleware/auth";

export const assistantRouter = Router();
assistantRouter.use(requireAuth);

const normalize=(text:string)=>text.toLowerCase().replace(/[^\w\s]/g," ").replace(/\b(please|can|you|could|want|to|me|i|show|open|tell)\b/g," ").replace(/\s+/g," ").trim();

assistantRouter.post("/intent", async (req,res)=>{
 const input=z.object({text:z.string().trim().min(2).max(500)}).parse(req.body);
 const text=normalize(input.text);
 const reply=(message:string,route?:string)=>res.json({success:true,data:{intent:"answer",message,route},message:"Assistant response"});

 if(/(market prices|mandi prices|recorded price|crop prices|agricultural prices)/.test(text)) return reply("Opening agricultural market prices.","/market-prices");
 if(/(disease detection|check.*(leaf|plant|disease)|disease report|crop disease)/.test(text)) return reply("Opening AI crop disease detection.","/disease-detection");
 if(/(dashboard|home)/.test(text)) return reply("Opening your dashboard.","/dashboard");
 if(/(marketplace|buy crops|find.*(tomato|mango|rice|wheat)|available products)/.test(text)) return reply("Opening the agricultural marketplace.","/marketplace");
 if(/(farm|farms)/.test(text)){
  if(req.auth!.role==="FARMER"){
   const farms=await prisma.farm.findMany({where:{ownerId:req.auth!.userId},include:{crops:true}});
   const area=farms.reduce((sum,f)=>sum+Number(f.areaDecimal),0);
   return reply(`You own ${farms.length} ${farms.length===1?"farm":"farms"} covering ${area} acres.`);
  }
  return reply("Opening farms.","/dashboard");
 }
 if(/(active crop|crops growing)/.test(text)){
  if(req.auth!.role==="FARMER"){
   const count=await prisma.crop.count({where:{farm:{ownerId:req.auth!.userId},status:{in:["SOWN","GROWING"]}}});
   return reply(`You have ${count} active crops.`);
  }
 }
 if(/wheat|rice|mango|maize|sugarcane|cotton|tomato/.test(text)){
  const commodity=text.match(/wheat|rice|mango|maize|sugarcane|cotton|tomato/)?.[0];
  const record=await prisma.marketPrice.findFirst({where:{commodity:{contains:commodity||""}},orderBy:{observedAt:"desc"}});
  if(record)return reply(`${commodity} is recorded at PKR ${record.pricePkrPerKg.toString()} per kilogram in ${record.city}. This is a demonstration or manually recorded price.`);
  return reply("I could not find a recent recorded price for that commodity.");
 }
 if(/(weather|temperature|rain|forecast)/.test(text)){
  const city=["lahore","multan","faisalabad","islamabad","rawalpindi","bahawalpur","sahiwal","gujranwala","peshawar","karachi","quetta","hyderabad"].find(name=>text.includes(name));
  if(city){
   try{
    const locations=await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&countryCode=PK`)).json() as {results?:{latitude:number;longitude:number;name:string}[]};
    const location=locations.results?.[0];
    if(location){
     const forecast=await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current=temperature_2m,precipitation&daily=precipitation_probability_max&timezone=Asia%2FKarachi&forecast_days=1`)).json() as {current:{temperature_2m:number};daily:{precipitation_probability_max:number[]}};
     return reply(`The current temperature in ${location.name} is ${forecast.current.temperature_2m} degrees Celsius. Rain probability is ${forecast.daily.precipitation_probability_max[0]} percent.`,`/weather?city=${encodeURIComponent(location.name)}`);
    }
   }catch{
    // Continue with navigation when the optional weather provider is unavailable.
   }
  }
  return reply("Opening agricultural weather.","/weather");
 }
 if(/auction|bidding/.test(text)){
  const count=await prisma.auction.count({where:{status:"LIVE"}});
  return reply(`${count} auctions are live.`, "/auctions");
 }
 if(/order|orders|pending/.test(text)){
  if(req.auth!.role==="EXPERT")return reply("Opening your consultations.","/dashboard/consultations");
  if(req.auth!.role==="ADMIN")return reply("Opening platform order administration.","/admin/orders");
  const where=req.auth!.role==="BUYER"?{buyerId:req.auth!.userId}:req.auth!.role==="FARMER"?{items:{some:{product:{sellerId:req.auth!.userId}}}}:null;
  if(!where)return reply("This account does not have personal order access.");
  const count=await prisma.order.count({where:{...where,...(/pending/.test(text)?{status:"PENDING" as const}:{})}});
  return reply(`You have ${count} ${/pending/.test(text)?"pending ":""}orders.`,`/dashboard/orders`);
 }
 if(/cart|shopping/.test(text))return reply("Opening your shopping cart.","/cart");
 if(/disease|leaf|detect/.test(text))return reply("Opening AI crop disease detection.","/disease-detection");
 if(/expert|consult/.test(text))return reply("Opening agricultural experts.","/experts");
 if(/community|post/.test(text))return reply("Opening the farmer community.","/community");
 if(/message|conversation/.test(text))return reply("Opening your conversations.","/messages");
 if(/notification/.test(text)){
  const count=await prisma.notification.count({where:{userId:req.auth!.userId,readAt:null}});
  return reply(`You have ${count} unread notifications.`);
 }
 if(/prices|market prices|mandi/.test(text))return reply("Opening agricultural market prices.","/market-prices");
 if(/weather/.test(text))return reply("Opening weather.","/weather");
 return reply("I did not understand that command. Try asking about farms, weather, prices, auctions, orders, experts or the marketplace.");
});
