"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type Cart={subtotalPkr:string;items:{id:string;quantity:string;product:{id:string;name:string;pricePkr:string;stock:string;weightUnit:string;images:{url:string}[]}}[]};

export default function CartPage(){
 const [cart,setCart]=useState<Cart|null>(null);const [error,setError]=useState("");
 async function load(){try{setCart(await api<Cart>("/api/v1/cart"))}catch(e){setError(e instanceof Error?e.message:"Unable to load cart")}}
 useEffect(()=>{const timer=window.setTimeout(()=>{void load()},0);return()=>window.clearTimeout(timer)},[]);
 async function update(id:string,quantity:string){try{setCart(await api<Cart>(`/api/v1/cart/items/${id}`,{method:"PATCH",body:JSON.stringify({quantity:Number(quantity)})}))}catch(e){setError(e instanceof Error?e.message:"Unable to update cart")}}
 async function remove(id:string){try{setCart(await api<Cart>(`/api/v1/cart/items/${id}`,{method:"DELETE"}))}catch(e){setError(e instanceof Error?e.message:"Unable to remove item")}}
 if(!cart)return <main className="grid min-h-screen place-items-center">{error||"Loading cart…"}</main>;
 return <main className="min-h-screen bg-[#F6F8F4]"><nav className="border-b border-stone-200 bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5"><a href="/" className="font-bold text-[#123D2B]">AgroNexus</a><a href="/marketplace" className="text-sm">Marketplace</a></div></nav><section className="mx-auto max-w-6xl px-5 py-10"><h1 className="text-4xl font-semibold">Your cart</h1>{error&&<p className="mt-4 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}<div className="mt-8 grid gap-6 md:grid-cols-[1fr_320px]"><div className="space-y-3">{cart.items.map(item=><article key={item.id} className="flex gap-4 rounded-2xl border border-stone-200 bg-white p-4"><img src={item.product.images[0]?.url||"/fields.jpg"} alt="" className="h-24 w-28 rounded-xl object-cover"/><div className="flex-1"><h2 className="font-semibold">{item.product.name}</h2><p className="mt-1 text-sm text-stone-500">PKR {Number(item.product.pricePkr).toLocaleString()} / {item.product.weightUnit}</p><div className="mt-3 flex items-center gap-3"><input aria-label="Quantity" type="number" step="0.001" min="0.001" value={item.quantity} onChange={e=>void update(item.id,e.target.value)} className="h-9 w-24 rounded-lg border px-2"/><button onClick={()=>void remove(item.id)} className="text-sm text-red-700">Remove</button></div></div></article>)}{!cart.items.length&&<p className="rounded-2xl border border-dashed p-10 text-center text-stone-500">Your cart is empty.</p>}</div><aside className="h-fit rounded-2xl bg-[#123D2B] p-6 text-white"><p className="text-sm text-white/70">Subtotal</p><p className="mt-2 text-3xl font-semibold">PKR {Number(cart.subtotalPkr).toLocaleString()}</p><a href="/checkout" className="mt-6 block rounded-lg bg-[#B7E66E] px-5 py-3 text-center font-bold text-[#123D2B]">Proceed to checkout</a></aside></div></section></main>
}
