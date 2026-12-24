"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import { ArrowRight, Wheat, ShoppingCart, Wallet, Microscope } from "lucide-react";

type Overview = Record<string, string | number>;

export default function DashboardPage() {
  const router=useRouter();
  const {user,loading}=useAuth();
  const [overview,setOverview]=useState<Overview|null>(null);
  const [error,setError]=useState("");
  const [retry,setRetry]=useState(0);

  useEffect(()=>{
    if(loading||!user)return;
    const timer=window.setTimeout(()=>{
      api<Overview>("/api/v1/dashboard/overview").then(setOverview).catch(caught=>{
        setError(caught instanceof Error?caught.message:"Dashboard data could not be loaded");
      });
    },0);
    return()=>window.clearTimeout(timer);
  },[loading,user,retry]);

  useEffect(()=>{if(!loading&&!user)router.replace("/login")},[loading,user,router]);
  if(loading||(!overview&&!error))return (
    <main className="p-6 md:p-8">
      <div className="h-8 w-64 animate-pulse rounded bg-stone-200"/>
      <div className="mt-6 grid gap-4 md:grid-cols-4">
        {[1,2,3,4].map(i=><div key={i} className="h-32 animate-pulse rounded-2xl bg-white"/>)}
      </div>
    </main>
  );
  if(error)return <main className="p-8"><div className="rounded-2xl border border-red-200 bg-red-50 p-6"><h1 className="text-xl font-semibold text-red-900">Dashboard unavailable</h1><p className="mt-2 text-sm text-red-700">{error}</p><button onClick={()=>{setError("");setOverview(null);setRetry(v=>v+1)}} className="mt-4 rounded-lg bg-[#103B2B] px-4 py-2 text-sm font-bold text-white">Retry</button></div></main>;
  if(!user)return null;

  const entries=Object.entries(overview||{}).filter(([key])=>key!=="role");
  const greeting=user.role==="FARMER"?"Good to see you":"Welcome back";
  return (
    <main className="min-h-[calc(100dvh-64px)] px-5 py-6 md:px-8 md:py-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-semibold text-[#278458]">{greeting}</p><h1 className="mt-1 text-3xl font-semibold text-[#172B21]">{user.role} dashboard</h1></div>
        <p className="text-sm text-[#64746B]">{new Date().toLocaleDateString("en-PK",{weekday:"long",month:"long",day:"numeric"})}</p>
      </header>
      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {entries.slice(0,8).map(([key,value])=><article key={key} className="rounded-2xl border border-[#E1E8E2] bg-white p-5 shadow-sm"><p className="text-xs font-bold uppercase tracking-wide text-[#64746B]">{key.replace(/([A-Z])/g," $1")}</p><p className="mt-3 text-3xl font-semibold text-[#103B2B]">{typeof value==="number"?value.toLocaleString():value}</p></article>)}
      </section>
      {user.role==="FARMER"&&<section className="mt-6"><h2 className="text-lg font-semibold">Quick actions</h2><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[["Farms","/dashboard/farms",Wheat],["Products","/dashboard/products",ShoppingCart],["Finance","/dashboard/finance",Wallet],["Disease detection","/disease-detection",Microscope]].map(([label,href,Icon])=>{const IconComponent=Icon as typeof Wheat;return<a key={String(label)} href={href as string} className="flex items-center justify-between rounded-2xl border border-[#E1E8E2] bg-white p-5 hover:border-[#278458]"><span className="flex items-center gap-3"><IconComponent size={20}/>{String(label)}</span><ArrowRight size={17}/></a>})}</div></section>}
    </main>
  );
}
