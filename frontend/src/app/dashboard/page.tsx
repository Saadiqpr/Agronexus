"use client";

import Farms from "./farms";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LayoutDashboard, LogOut, Package, ShoppingBag, ShoppingCart, Sprout, Wheat } from "lucide-react";
import { Gavel, MessageCircle } from "lucide-react";
import { CloudSun, ChartNoAxesCombined, Users, MessagesSquare } from "lucide-react";
import { Microscope, Mic } from "lucide-react";
import { Wallet, UserRound } from "lucide-react";
import { NotificationBell } from "@/components/notification-bell";
import { useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [overview,setOverview]=useState<Record<string,string|number>|null>(null);
  useEffect(()=>{if(!loading&&user){const timer=window.setTimeout(()=>{api<Record<string,string|number>>("/api/v1/dashboard/overview").then(setOverview).catch(()=>setOverview(null))},0);return()=>window.clearTimeout(timer)}},[loading,user]);
  useEffect(() => { if (!loading && !user) router.replace("/login"); }, [loading, user, router]);
  if (loading) return <main className="flex min-h-screen items-center justify-center">Loading account...</main>;
  if (!user) return null;

  return (
    <main className="min-h-screen bg-[#f7f8f3]">
      <aside className="fixed left-0 top-0 h-full w-64 border-r border-slate-200 bg-white p-6 max-md:hidden">
        <div className="flex items-center gap-2 font-bold text-green-900"><Sprout /> AgroNexus</div>
        <nav className="mt-10 space-y-2 text-sm">
          <a className="flex items-center gap-3 rounded-lg bg-green-50 px-4 py-3 font-semibold text-green-900" href="/dashboard"><LayoutDashboard size={18} /> Dashboard</a>
          {user.role === "FARMER" && <><a className="flex items-center gap-3 px-4 py-3 text-slate-600" href="#farms"><Wheat size={18} /> My farms</a><a className="flex items-center gap-3 px-4 py-3 text-slate-600" href="/dashboard/products"><Package size={18} /> My products</a><a className="flex items-center gap-3 px-4 py-3 text-slate-600" href="/dashboard/auctions"><Gavel size={18} /> Create auction</a><a className="flex items-center gap-3 px-4 py-3 text-slate-600" href="/dashboard/orders"><ShoppingBag size={18} /> Sales orders</a></>}
          {user.role === "BUYER" && <><a className="flex items-center gap-3 px-4 py-3 text-slate-600" href="/marketplace"><ShoppingBag size={18} /> Marketplace</a><a className="flex items-center gap-3 px-4 py-3 text-slate-600" href="/auctions"><Gavel size={18} /> Live auctions</a><a className="flex items-center gap-3 px-4 py-3 text-slate-600" href="/cart"><ShoppingCart size={18} /> Shopping cart</a><a className="flex items-center gap-3 px-4 py-3 text-slate-600" href="/dashboard/orders"><Package size={18} /> My orders</a></>}
          <a className="flex items-center gap-3 px-4 py-3 text-slate-600" href="/messages"><MessageCircle size={18} /> Messages</a>
          <a className="flex items-center gap-3 px-4 py-3 text-slate-600" href="/marketplace"><ShoppingBag size={18} /> Marketplace</a>
          <a className="flex items-center gap-3 px-4 py-3 text-slate-600" href="/weather"><CloudSun size={18} /> Weather</a>
          <a className="flex items-center gap-3 px-4 py-3 text-slate-600" href="/market-prices"><ChartNoAxesCombined size={18} /> Market prices</a>
          <a className="flex items-center gap-3 px-4 py-3 text-slate-600" href="/experts"><Users size={18} /> Agricultural experts</a>
          <a className="flex items-center gap-3 px-4 py-3 text-slate-600" href="/community"><MessagesSquare size={18} /> Community</a>
          {user.role==="FARMER"&&<><a className="flex items-center gap-3 px-4 py-3 text-slate-600" href="/disease-detection"><Microscope size={18} /> Disease detection</a><a className="flex items-center gap-3 px-4 py-3 text-slate-600" href="/dashboard/consultations"><Users size={18} /> Consultations</a></>}
          {user.role==="FARMER"&&<a className="flex items-center gap-3 px-4 py-3 text-slate-600" href="/dashboard/finance"><Wallet size={18} /> Farm finance</a>}
          <a className="flex items-center gap-3 px-4 py-3 text-slate-600" href="/profile"><UserRound size={18} /> Profile</a>
          <a className="flex items-center gap-3 px-4 py-3 text-slate-600" href="/voice-assistant"><Mic size={18} /> Voice assistant</a>
          {user.role==="EXPERT"&&<a className="flex items-center gap-3 px-4 py-3 text-slate-600" href="/dashboard/consultations"><Users size={18} /> Consultation requests</a>}
          {user.role==="ADMIN"&&<a className="flex items-center gap-3 px-4 py-3 text-slate-600" href="/admin"><LayoutDashboard size={18} /> Administration</a>}
        </nav>
        <button onClick={async () => { await logout(); router.replace("/login"); }} className="absolute bottom-6 flex items-center gap-3 px-4 text-sm text-slate-500"><LogOut size={18} /> Logout</button>
      </aside>
      <section className="p-6 md:ml-64 md:p-10">
        <div className="mb-5 flex justify-end"><NotificationBell /></div>
        <button className="mb-5 md:hidden" onClick={async()=>{await logout(); router.replace("/login")}}>Sign out</button>
        {overview&&<div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Object.entries(overview).filter(([key])=>key!=="role").slice(0,8).map(([key,value])=><article key={key} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs uppercase text-slate-500">{key.replace(/([A-Z])/g," $1")}</p><p className="mt-2 text-2xl font-semibold">{typeof value==="number"?value.toLocaleString():value}</p></article>)}</div>}
        {user.role==="FARMER"?<Farms/>:<><header><p className="text-sm text-slate-500">{user.role} workspace</p><h1 className="mt-1 text-3xl font-semibold">Welcome to AgroNexus</h1></header></>}
      </section>
    </main>
  );
}

