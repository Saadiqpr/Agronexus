"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Search, ShoppingCart } from "lucide-react";
import { api } from "@/lib/api";

type Product={id:string;name:string;pricePkr:string;stock:string;weightUnit:string;city:string;province:string;images:{url:string}[];seller:{profile?:{fullName:string}};category:{name:string}};
type Category={id:string;name:string};

export default function Marketplace(){
 const router=useRouter();
 const [items,setItems]=useState<Product[]>([]);
 const [categories,setCategories]=useState<Category[]>([]);
 const [search,setSearch]=useState("");
 const [categoryId,setCategoryId]=useState("");
 const [city,setCity]=useState("");
 const [error,setError]=useState("");
 const load=useCallback(async()=>{
  try{
   const params=new URLSearchParams();
   if(search) params.set("search",search); if(categoryId)params.set("categoryId",categoryId);if(city)params.set("city",city);
   const result=await api<{items:Product[]}>("/api/v1/products"+(params.size?"?"+params:""));
   setItems(result.items);
  }catch(e){setError(e instanceof Error?e.message:"Unable to load marketplace")}
 },[search,categoryId,city]);
 useEffect(()=>{const timer=window.setTimeout(()=>{void load();api<Category[]>("/api/v1/products/categories").then(setCategories).catch(()=>setCategories([]));},0);return()=>window.clearTimeout(timer)},[load]);
 async function addToCart(productId:string){
  try{await api("/api/v1/cart/items",{method:"POST",body:JSON.stringify({productId,quantity:1})});router.push("/cart")}catch(e){setError(e instanceof Error?e.message:"Sign in as a buyer to add items")}
 }
 return <main className="min-h-screen bg-[#F6F8F4]"><nav className="border-b border-stone-200 bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5"><a href="/" className="font-bold text-[#123D2B]">AgroNexus</a><div className="flex gap-4 text-sm"><a href="/dashboard">Dashboard</a><a href="/cart" className="flex items-center gap-1"><ShoppingCart size={16}/>Cart</a></div></div></nav>
 <section className="mx-auto max-w-7xl px-5 py-10"><header><p className="text-sm font-bold uppercase tracking-widest text-[#237A4B]">Agricultural marketplace</p><h1 className="mt-2 text-4xl font-semibold">Find quality farm produce</h1></header>
 <div className="mt-8 grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 md:grid-cols-[1fr_220px_180px_auto]"><label className="relative"><Search size={17} className="absolute left-3 top-3 text-stone-400"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search products" className="h-11 w-full rounded-lg border border-stone-200 pl-10 pr-3"/></label><select value={categoryId} onChange={e=>setCategoryId(e.target.value)} className="h-11 rounded-lg border border-stone-200 px-3"><option value="">All categories</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select><input value={city} onChange={e=>setCity(e.target.value)} placeholder="City" className="h-11 rounded-lg border border-stone-200 px-3"/><button onClick={()=>void load()} className="h-11 rounded-lg bg-[#123D2B] px-5 font-bold text-white">Search</button></div>
 {error&&<p role="alert" className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
 <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map(p=><article key={p.id} className="overflow-hidden rounded-2xl border border-stone-200 bg-white"><div className="h-52 bg-[#EDF3E8]"><img src={p.images[0]?.url||"/fields.jpg"} alt={p.name} className="h-full w-full object-cover"/></div><div className="p-5"><span className="text-xs font-bold text-[#237A4B]">{p.category.name}</span><h2 className="mt-2 text-xl font-semibold">{p.name}</h2><p className="mt-2 flex items-center gap-1 text-sm text-stone-500"><MapPin size={14}/>{p.city}, {p.province}</p><p className="mt-2 text-sm text-stone-500">{p.stock} {p.weightUnit} available</p><div className="mt-5 flex items-center justify-between"><p className="text-xl font-bold">PKR {Number(p.pricePkr).toLocaleString()}<span className="text-xs font-normal"> / {p.weightUnit}</span></p><div className="flex gap-2"><a href={`/marketplace/${p.id}`} className="rounded-lg border border-[#237A4B] px-3 py-2 text-sm font-bold text-[#237A4B]">View</a><button onClick={()=>void addToCart(p.id)} className="rounded-lg bg-[#123D2B] p-2 text-white" aria-label={`Add ${p.name} to cart`}><ShoppingCart size={17}/></button></div></div></div></article>)}</div>
 {!items.length&&!error&&<p className="mt-12 text-stone-500">No products match your search.</p>}
 </section></main>
}
