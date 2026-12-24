"use client";
import{useEffect,useState}from"react";import{api}from"@/lib/api";
type Overview=Record<string,string|number>;
export default function AdminPage(){const[data,setData]=useState<Overview|null>(null);const[error,setError]=useState("");
 useEffect(()=>{const t=window.setTimeout(()=>{api<Overview>("/api/v1/admin/overview").then(setData).catch(e=>setError(e.message))},0);return()=>window.clearTimeout(t)},[]);
 if(error)return <main className="grid min-h-screen place-items-center">{error}</main>;
 if(!data)return <main className="grid min-h-screen place-items-center">Loading administration...</main>;
 return <main className="min-h-screen bg-[#F6F8F4] px-5 py-10"><section className="mx-auto max-w-7xl"><p className="text-sm font-bold uppercase tracking-widest text-[#237A4B]">Platform administration</p><h1 className="mt-2 text-4xl font-semibold">Administration overview</h1><div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Object.entries(data).map(([key,value])=><article key={key} className="rounded-2xl border bg-white p-5"><p className="text-xs uppercase text-stone-500">{key.replace(/([A-Z])/g," $1")}</p><p className="mt-3 text-3xl font-semibold">{typeof value==="string"&&value.startsWith("P")?value:typeof value==="number"?value.toLocaleString():value}</p></article>)}</div></section></main>
}
