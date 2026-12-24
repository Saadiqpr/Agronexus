"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Leaf, MapPin, ShoppingBag, Sprout, Wheat } from "lucide-react";
import { api } from "@/lib/api";

type Product = { id:string; name:string; pricePkr:string; stock:string; weightUnit:string; city:string; province:string; images:{url:string}[]; seller:{profile?:{fullName:string}}; category:{name:string} };

export default function Home() {
  const [data,setData]=useState<{stats:{farmers:number;buyers:number;products:number};featured:Product[]}|null>(null);
  useEffect(()=>{const timer=window.setTimeout(()=>{api<{stats:{farmers:number;buyers:number;products:number};featured:Product[]}>("/api/v1/public/platform").then(setData).catch(()=>setData(null));},0);return()=>window.clearTimeout(timer)},[]);
  return (
    <main className="min-h-screen bg-[#F6F8F4] text-[#172B21]">
      <nav className="fixed z-30 w-full border-b border-white/10 bg-[#123D2B]/95 text-white backdrop-blur">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5">
          <a href="/" className="flex items-center gap-2 text-xl font-bold"><span className="grid h-10 w-10 place-items-center rounded-full bg-[#B7E66E] text-[#123D2B]"><Sprout size={22}/></span>AgroNexus</a>
          <div className="hidden items-center gap-8 text-sm md:flex"><a href="/">Home</a><a href="/marketplace">Marketplace</a><a href="/weather">Weather</a><a href="/disease-detection">Disease Detection</a><a href="/experts">Experts</a><a href="/community">Community</a><a href="/#features">Features</a><a href="/#about">About</a></div>
          <div className="flex items-center gap-3"><a href="/login" className="hidden text-sm sm:block">Login</a><a href="/register" className="rounded-lg bg-[#B7E66E] px-4 py-3 text-sm font-bold text-[#123D2B]">Get Started</a></div>
        </div>
      </nav>
      <section className="relative flex min-h-[680px] items-end overflow-hidden bg-[#123D2B] pt-20">
        <div className="absolute inset-0 bg-[url('/fields.jpg')] bg-cover bg-center opacity-55" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#123D2B_0%,rgba(18,61,43,.84)_48%,rgba(18,61,43,.12)_100%)]" />
        <div className="relative mx-auto w-full max-w-7xl px-5 py-20 text-white">
          <p className="mb-5 text-sm font-bold uppercase tracking-[0.24em] text-[#B7E66E]">Pakistan's agricultural network</p>
          <h1 className="max-w-3xl text-5xl font-semibold leading-[1.05] md:text-7xl">Connecting Farmers. Growing Opportunities.</h1>
          <p className="mt-7 max-w-xl text-lg leading-8 text-white/80">Manage your farm, discover agricultural products and connect with buyers and experts in one dependable platform.</p>
          <div className="mt-9 flex flex-wrap gap-3"><a href="/marketplace" className="flex items-center gap-2 rounded-lg bg-[#B7E66E] px-6 py-4 font-bold text-[#123D2B]">Explore Marketplace <ArrowRight size={18}/></a><a href="/register" className="rounded-lg border border-white/40 px-6 py-4 font-bold">Join AgroNexus</a></div>
        </div>
      </section>
      <section id="features" className="mx-auto max-w-7xl px-5 py-24">
        <div className="max-w-xl"><p className="text-sm font-bold uppercase tracking-widest text-[#237A4B]">Built for modern agriculture</p><h2 className="mt-3 text-4xl font-semibold">One platform for every growing decision</h2></div>
        <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-[#DCE4D8] bg-[#DCE4D8] md:grid-cols-3">
          {[["Smart Farm Management","Track farms, crops and harvest activity.",Sprout,false],["Agricultural Marketplace","Create listings and trade agricultural products.",ShoppingBag,false],["Live Crop Auctions","Competitive agricultural auctions.","Coming soon",true],["Expert Consultation","Connect with qualified agricultural experts.","Coming soon",true],["Crop Disease Assistance","Practical crop health support.","Coming soon",true],["Weather Intelligence","Local agricultural weather planning.","Coming soon",true]].map(([title,copy,icon,soon])=>{
            const Icon=typeof icon==="object"?icon:Leaf;
            return <article key={title as string} className="min-h-56 bg-white p-7"><Icon size={24} className="text-[#237A4B]"/><h3 className="mt-6 text-xl font-semibold">{title as string}</h3><p className="mt-3 text-sm leading-6 text-stone-600">{copy as string}</p>{soon&&<span className="mt-5 inline-block rounded-full bg-[#EDF3E8] px-3 py-1 text-xs font-bold text-[#237A4B]">Coming soon</span>}</article>
          })}
        </div>
      </section>
      <section id="about" className="bg-[#123D2B] py-24 text-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 md:grid-cols-2 md:items-center"><div><p className="text-sm font-bold uppercase tracking-widest text-[#B7E66E]">How it works</p><h2 className="mt-3 text-4xl font-semibold">From registration to successful trade</h2></div><div className="grid gap-5 sm:grid-cols-2">{["Register","Manage or discover","Connect and trade","Track activity"].map((step,i)=><div key={step} className="rounded-xl border border-white/10 p-5"><span className="text-[#B7E66E]">0{i+1}</span><p className="mt-3 font-semibold">{step}</p></div>)}</div></div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-24">
        <div className="flex items-end justify-between"><div><p className="text-sm font-bold uppercase tracking-widest text-[#237A4B]">Fresh marketplace listings</p><h2 className="mt-3 text-4xl font-semibold">Agricultural products</h2></div><a href="/marketplace" className="hidden items-center gap-2 text-sm font-bold text-[#237A4B] sm:flex">View marketplace <ArrowRight size={16}/></a></div>
        {data?.featured?.length ? <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{data.featured.map((product)=><article key={product.id} className="overflow-hidden rounded-2xl border border-[#DCE4D8] bg-white"><div className="h-52 bg-[#EDF3E8]"><img src={product.images[0]?.url||"/fields.jpg"} alt={product.name} className="h-full w-full object-cover"/></div><div className="p-5"><span className="text-xs font-bold text-[#237A4B]">{product.category.name}</span><h3 className="mt-2 text-xl font-semibold">{product.name}</h3><p className="mt-2 flex items-center gap-1 text-sm text-stone-500"><MapPin size={14}/>{product.city}, {product.province}</p><div className="mt-5 flex items-end justify-between"><p className="text-xl font-bold">PKR {Number(product.pricePkr).toLocaleString()}<span className="text-xs font-normal text-stone-500"> / {product.weightUnit}</span></p><a href={`/marketplace/${product.id}`} className="rounded-lg border border-[#237A4B] px-3 py-2 text-sm font-bold text-[#237A4B]">View</a></div></div></article>)}</div>:<p className="mt-10 text-stone-500">Marketplace listings will appear here.</p>}
      </section>
      <section className="border-y border-[#DCE4D8] bg-white py-14"><div className="mx-auto grid max-w-7xl grid-cols-3 px-5 text-center">{[["Farmers",data?.stats.farmers||0],["Available products",data?.stats.products||0],["Buyers",data?.stats.buyers||0]].map(([label,value])=><div key={label}><p className="text-3xl font-semibold text-[#123D2B] md:text-5xl">{value}</p><p className="mt-2 text-xs text-stone-500 md:text-sm">{label}</p></div>)}</div></section>
      <footer className="bg-[#102C21] py-16 text-white"><div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-8 px-5"><div><div className="flex items-center gap-2 text-xl font-bold"><Wheat/> AgroNexus</div><p className="mt-3 max-w-md text-sm text-white/60">A professional agricultural marketplace and farm assistance platform.</p></div><div className="flex gap-6 text-sm"><a href="/marketplace">Marketplace</a><a href="/login">Login</a><a href="/register">Register</a></div></div></footer>
    </main>
  );
}
