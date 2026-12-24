"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sprout, LayoutDashboard, Wheat, Package, Gavel, ShoppingBag, ShoppingCart, CloudSun, ChartNoAxesCombined, Users, MessagesSquare, Microscope, Wallet, UserRound, Mic, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { NotificationBell } from "@/components/notification-bell";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname=usePathname();
  const router=useRouter();
  const {user,logout}=useAuth();
  const [open,setOpen]=useState(false);
  if(!user)return <>{children}</>;

  const common=[["Dashboard","/dashboard",LayoutDashboard]];
  const roleItems=user.role==="FARMER"
    ? [["My Farms","/dashboard/farms",Wheat],["My Crops","/dashboard/farms",Sprout],["My Products","/dashboard/products",Package],["Sales Orders","/dashboard/orders",ShoppingBag],["Farm Finance","/dashboard/finance",Wallet],["Auctions","/auctions",Gavel],["Disease Detection","/disease-detection",Microscope]]
    : user.role==="BUYER"
      ? [["Marketplace","/marketplace",ShoppingBag],["Shopping Cart","/cart",ShoppingCart],["My Orders","/dashboard/orders",Package],["Live Auctions","/auctions",Gavel]]
      : user.role==="EXPERT"
        ? [["Consultations","/dashboard/consultations",Users],["Community","/community",MessagesSquare]]
        : [["Overview","/admin",LayoutDashboard],["Users","/admin/users",Users],["Expert Approvals","/admin/experts",Users]];
  const nav=[...common,...roleItems,["Marketplace","/marketplace",ShoppingBag],["Weather","/weather",CloudSun],["Market Prices","/market-prices",ChartNoAxesCombined],["Community","/community",MessagesSquare],["Experts","/experts",Users],["Messages","/messages",MessagesSquare],["Profile","/profile",UserRound],["Voice Assistant","/voice-assistant",Mic]];

  return (
    <main className="h-[100dvh] overflow-hidden bg-[#F5F7F4]">
      <aside className="fixed left-0 top-0 hidden h-[100dvh] w-64 flex-col border-r border-[#E1E8E2] bg-white md:flex">
        <div className="flex h-16 shrink-0 items-center border-b border-[#E1E8E2] px-5">
          <a href="/dashboard" className="flex items-center gap-2 font-bold text-[#103B2B]"><span className="grid h-9 w-9 place-items-center rounded-full bg-[#C5EC82]"><Sprout size={20}/></span>AgroNexus</a>
        </div>
        <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
          {nav.map(([label,href,Icon])=>{
            const active=pathname===href;
            const IconComponent=Icon as typeof LayoutDashboard;
            return <a key={`${label}-${href}`} href={href as string} className={`mb-1 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${active?"bg-[#EAF3E8] font-semibold text-[#103B2B]":"text-[#64746B] hover:bg-[#F5F7F4]"}`}><IconComponent size={18}/>{label as string}</a>
          })}
        </nav>
        <div className="shrink-0 border-t border-[#E1E8E2] p-3">
          <div className="mb-2 px-2"><p className="truncate text-sm font-semibold">{user.email}</p><p className="text-xs text-[#64746B]">{user.role}</p></div>
          <button onClick={async()=>{await logout();router.replace("/login")}} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-red-700 hover:bg-red-50"><LogOut size={18}/>Logout</button>
        </div>
      </aside>
      <section className="h-[100dvh] overflow-y-auto md:ml-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E1E8E2] bg-white/95 px-4 backdrop-blur md:px-8">
          <button className="md:hidden" onClick={()=>setOpen(true)} aria-label="Open navigation"><Menu size={22}/></button>
          <div className="hidden text-sm text-[#64746B] md:block">{pathname.replace("/"," ").replaceAll("/"," / ")}</div>
          <div className="flex items-center gap-3"><span className="rounded-full bg-[#EAF3E8] px-3 py-1 text-xs font-bold text-[#103B2B]">{user.role}</span><NotificationBell/></div>
        </header>
        <div>{children}</div>
      </section>
      {open&&<div className="fixed inset-0 z-50 md:hidden"><button className="absolute inset-0 bg-black/30" aria-label="Close navigation" onClick={()=>setOpen(false)}/><aside className="relative flex h-[100dvh] w-72 flex-col bg-white"><div className="flex h-16 items-center justify-between border-b px-5"><span className="flex items-center gap-2 font-bold text-[#103B2B]"><Sprout size={20}/>AgroNexus</span><button onClick={()=>setOpen(false)} aria-label="Close"><X size={20}/></button></div>      <nav className="min-h-0 flex-1 overflow-y-auto p-3">{nav.map(([label,href,Icon])=>{const IconComponent=Icon as typeof LayoutDashboard;return<a key={String(label)} href={href as string} onClick={()=>setOpen(false)} className="mb-1 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-[#64746B]"><IconComponent size={18}/>{label as string}</a>})}</nav><div className="border-t p-3"><button onClick={async()=>{await logout();router.replace("/login")}} className="flex w-full items-center gap-3 px-3 py-2 text-sm text-red-700"><LogOut size={18}/>Logout</button></div></aside></div>}
    </main>
  );
}
