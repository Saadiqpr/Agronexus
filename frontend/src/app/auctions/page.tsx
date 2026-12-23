"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type Auction={id:string;title:string;status:string;startsAt:string;endsAt:string;startingBidPkr:string;currentBidPkr:string;quantity:string;city:string;product:{name:string;weightUnit:string;images:{url:string}[]}};

export default function AuctionsPage(){
 const [auctions,setAuctions]=useState<Auction[]>([]);
 useEffect(()=>{const timer=window.setTimeout(()=>{api<{id:string}[]|Auction[]>(`/api/v1/auctions`).then((data)=>setAuctions(data as Auction[])).catch(()=>setAuctions([]))},0);return()=>window.clearTimeout(timer)},[]);
 return <main className="min-h-screen bg-[#F6F8F4]"><nav className="border-b bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5"><a href="/" className="font-bold text-[#123D2B]">AgroNexus</a><div className="flex gap-5 text-sm"><a href="/marketplace">Marketplace</a><a href="/dashboard">Dashboard</a></div></div></nav><section className="mx-auto max-w-7xl px-5 py-10"><p className="text-sm font-bold uppercase tracking-widest text-[#237A4B]">Live agricultural auctions</p><h1 className="mt-2 text-4xl font-semibold">Current opportunities</h1><div className="mt-8 grid gap-5 md:grid-cols-3">{auctions.map(a=><article key={a.id} className="overflow-hidden rounded-2xl border border-stone-200 bg-white"><img src={a.product.images[0]?.url||"/fields.jpg"} alt={a.product.name} className="h-48 w-full object-cover"/><div className="p-5"><span className="rounded-full bg-lime-100 px-3 py-1 text-xs font-bold text-green-800">{a.status}</span><h2 className="mt-4 text-xl font-semibold">{a.title}</h2><p className="mt-2 text-sm text-stone-500">{a.city} · {a.quantity} {a.product.weightUnit}</p><p className="mt-5 text-sm text-stone-500">Current bid</p><p className="text-2xl font-bold">PKR {Number(a.currentBidPkr).toLocaleString()}</p><p className="mt-2 text-sm text-stone-500">Ends {new Date(a.endsAt).toLocaleString()}</p><a href={`/auctions/${a.id}`} className="mt-5 block rounded-lg bg-[#123D2B] px-4 py-3 text-center font-bold text-white">View auction</a></div></article>)}</div>{!auctions.length&&<p className="mt-10 text-stone-500">No auctions are available.</p>}</section></main>
}
