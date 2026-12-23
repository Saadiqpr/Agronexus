"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type Order={id:string;status:string;subtotalPkr:string;createdAt:string;items:{quantity:string;unitPricePkr:string;product:{name:string}}[]};

export default function Orders(){
 const [orders,setOrders]=useState<Order[]>([]);const [error,setError]=useState("");
 async function load(){try{setOrders(await api<Order[]>("/api/v1/orders"))}catch(e){setError(e instanceof Error?e.message:"Unable to load orders")}}
 useEffect(()=>{const timer=window.setTimeout(()=>{void load()},0);return()=>window.clearTimeout(timer)},[]);
 async function cancel(id:string){try{await api(`/api/v1/orders/${id}/status`,{method:"PATCH",body:JSON.stringify({status:"CANCELLED"})});await load()}catch(e){setError(e instanceof Error?e.message:"Unable to cancel order")}}
 return <main className="min-h-screen bg-[#F6F8F4] px-5 py-10"><section className="mx-auto max-w-5xl"><h1 className="text-4xl font-semibold">My orders</h1>{error&&<p className="mt-4 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}<div className="mt-8 space-y-4">{orders.map(order=><article key={order.id} className="rounded-2xl border border-stone-200 bg-white p-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-sm text-stone-500">Order {order.id.slice(-8).toUpperCase()}</p><p className="mt-1 text-xl font-semibold">PKR {Number(order.subtotalPkr).toLocaleString()}</p></div><span className="rounded-full bg-lime-100 px-3 py-1 text-xs font-bold text-green-800">{order.status}</span></div><div className="mt-5 border-t pt-4 text-sm text-stone-600">{order.items.map((item,i)=><p key={i}>{item.product.name} × {item.quantity}</p>)}</div><div className="mt-5 flex gap-4 text-sm font-bold">{order.status==="PENDING"&&<button onClick={()=>void cancel(order.id)} className="text-red-700">Cancel order</button>}<a href={`${process.env.NEXT_PUBLIC_API_URL||"http://localhost:5000"}/api/v1/orders/${order.id}/invoice`} target="_blank" className="text-[#237A4B]">Download invoice</a></div></article>)}{!orders.length&&!error&&<p className="mt-10 text-stone-500">No orders have been placed.</p>}</div></section></main>
}
