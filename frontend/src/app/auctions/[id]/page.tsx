"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useSocket } from "@/providers/socket-provider";

type Auction={id:string;title:string;description:string;status:string;startsAt:string;endsAt:string;startingBidPkr:string;currentBidPkr:string;minimumIncrementPkr:string;quantity:string;city:string;farmer:{id:string;profile?:{fullName:string}};product:{name:string;weightUnit:string;images:{url:string}[]};bids?:{id:string;amountPkr:string;bidder:{profile?:{fullName:string}}}[]};

export default function AuctionDetail(){
 const socket=useSocket();
 const router=useRouter();
 const params=useParams<{id:string}>();const [auction,setAuction]=useState<Auction|null>(null);const [amount,setAmount]=useState("");const [error,setError]=useState("");const [remaining,setRemaining]=useState("");const [participantCount,setParticipantCount]=useState(0);
 useEffect(()=>{
   const timer=window.setTimeout(()=>{api<Auction>(`/api/v1/auctions/${params.id}`).then(a=>{setAuction(a);setAmount(String(Number(a.currentBidPkr)+Number(a.minimumIncrementPkr)))}).catch(e=>setError(e.message))},0);
   if(!socket)return()=>window.clearTimeout(timer);
   socket.emit("auction:join",params.id,(response:{auction?:Auction})=>{if(response?.auction)setAuction(response.auction)});
   const updated=(payload:{currentBidPkr:string})=>setAuction(current=>current?{...current,currentBidPkr:payload.currentBidPkr}:current);
   const participants=(payload:{count:number})=>setParticipantCount(payload.count);
   const completed=(payload:{auctionId:string;winnerId:string|null})=>{if(payload.auctionId===params.id)void api<Auction>(`/api/v1/auctions/${params.id}`).then(setAuction)};
   socket.on("auction:updated",updated);socket.on("auction:participants",participants);socket.on("auction:completed",completed);
   return()=>{window.clearTimeout(timer);socket.emit("auction:leave",params.id);socket.off("auction:updated",updated);socket.off("auction:participants",participants);socket.off("auction:completed",completed)};
 },[params.id,socket]);
 useEffect(()=>{if(!auction)return;const timer=window.setInterval(()=>{const milliseconds=new Date(auction.endsAt).getTime()-Date.now();setRemaining(milliseconds<=0?"Completed":`${Math.max(0,Math.floor(milliseconds/60000))}m ${Math.max(0,Math.floor((milliseconds/1000)%60))}s`)},500);return()=>window.clearInterval(timer)},[auction]);
 async function bid(){if(!auction)return;try{await api(`/api/v1/auctions/${auction.id}/bid`,{method:"POST",body:JSON.stringify({amountPkr:Number(amount)})});setError("");}catch(e){setError(e instanceof Error?e.message:"Bid rejected")}}
 async function messageSeller(){if(!auction)return;try{await api("/api/v1/messages/conversations",{method:"POST",body:JSON.stringify({userId:auction.farmer.id})});router.push("/messages")}catch(e){setError(e instanceof Error?e.message:"Unable to start conversation")}}
 if(!auction)return <main className="grid min-h-screen place-items-center">{error||"Loading auction..."}</main>;
 return <main className="min-h-screen bg-[#F6F8F4]"><nav className="border-b bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5"><a href="/" className="font-bold text-[#123D2B]">AgroNexus</a><a href="/auctions" className="text-sm">All auctions</a></div></nav><section className="mx-auto grid max-w-7xl gap-8 px-5 py-10 lg:grid-cols-[1.4fr_1fr]"><div><img src={auction.product.images[0]?.url||"/fields.jpg"} alt={auction.product.name} className="h-[420px] w-full rounded-3xl object-cover"/><h1 className="mt-6 text-4xl font-semibold">{auction.title}</h1><p className="mt-4 leading-7 text-stone-600">{auction.description}</p><button onClick={()=>void messageSeller()} className="mt-5 rounded-lg border border-[#237A4B] px-4 py-3 font-bold text-[#237A4B]">Message seller</button></div><aside className="h-fit rounded-3xl bg-[#123D2B] p-6 text-white"><p className="text-sm text-white/70">{auction.status} · {participantCount} connected</p><p className="mt-4 text-sm">Time remaining</p><p className="mt-1 text-3xl font-semibold">{remaining}</p><div className="mt-6 grid grid-cols-2 gap-4"><div><p className="text-xs text-white/60">Starting bid</p><p className="mt-1 font-semibold">PKR {Number(auction.startingBidPkr).toLocaleString()}</p></div><div><p className="text-xs text-white/60">Current bid</p><p className="mt-1 font-semibold text-lime-300">PKR {Number(auction.currentBidPkr).toLocaleString()}</p></div></div><label className="mt-6 block text-sm">Your bid<input type="number" value={amount} onChange={e=>setAmount(e.target.value)} className="mt-2 h-12 w-full rounded-lg px-3 text-[#172B21]"/></label><button onClick={()=>void bid()} disabled={auction.status!== "LIVE"} className="mt-4 h-12 w-full rounded-lg bg-[#B7E66E] font-bold text-[#123D2B] disabled:cursor-not-allowed disabled:opacity-50">Place bid</button>{error&&<p className="mt-4 text-sm text-red-200">{error}</p>}</aside></section></main>
}
