"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

type Cart={subtotalPkr:string;items:{id:string;quantity:string;product:{name:string;pricePkr:string}}[]};

export default function Checkout(){
 const router=useRouter();const [cart,setCart]=useState<Cart|null>(null);const [error,setError]=useState("");const [busy,setBusy]=useState(false);
 useEffect(()=>{const timer=window.setTimeout(()=>{api<Cart>("/api/v1/cart").then(setCart).catch(e=>setError(e.message));},0);return()=>window.clearTimeout(timer)},[]);
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError("");const form=new FormData(e.currentTarget);try{await api("/api/v1/orders",{method:"POST",headers:{"x-idempotency-key":crypto.randomUUID()},body:JSON.stringify(Object.fromEntries(form))});router.push("/dashboard/orders")}catch(e){setError(e instanceof Error?e.message:"Unable to place order")}finally{setBusy(false)}}
 return <main className="min-h-screen bg-[#F6F8F4] px-5 py-10"><form onSubmit={submit} className="mx-auto grid max-w-5xl gap-6 md:grid-cols-[1fr_340px]"><div className="rounded-2xl bg-white p-6 md:p-8"><h1 className="text-3xl font-semibold">Checkout</h1><p className="mt-2 text-sm text-stone-500">Cash on Delivery</p>{error&&<p className="mt-5 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}<div className="mt-7 grid gap-4 sm:grid-cols-2">{[["buyerName","Full name","text"],["buyerPhone","Contact number","tel"],["deliveryCity","City","text"],["deliveryProvince","Province","text"]].map(([name,label,type])=><label key={name} className="text-sm font-semibold">{label}<input required name={name} type={type} className="mt-2 h-12 w-full rounded-lg border border-stone-300 px-3"/></label>)}</div><label className="mt-4 block text-sm font-semibold">Delivery address<textarea required name="deliveryAddress" rows={3} className="mt-2 w-full rounded-lg border border-stone-300 p-3"/></label></div><aside className="h-fit rounded-2xl bg-[#123D2B] p-6 text-white"><p className="text-sm text-white/70">Order summary</p>{cart?.items.map(item=><div key={item.id} className="mt-4 flex justify-between gap-3 text-sm"><span>{item.product.name} × {item.quantity}</span><span>PKR {Number(item.product.pricePkr)*Number(item.quantity)}</span></div>)}<div className="mt-6 border-t border-white/20 pt-5"><p className="text-sm text-white/70">Total</p><p className="mt-1 text-3xl font-semibold">PKR {Number(cart?.subtotalPkr||0).toLocaleString()}</p></div><button disabled={busy||!cart?.items.length} className="mt-6 h-12 w-full rounded-lg bg-[#B7E66E] font-bold text-[#123D2B] disabled:opacity-50">{busy?"Placing order…":"Confirm order"}</button></aside></form></main>
}
