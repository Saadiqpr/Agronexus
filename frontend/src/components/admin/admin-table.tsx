"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";

type Props={title:string;endpoint:string;columns:string[];mutateActive?:boolean};

export function AdminTable({title,endpoint,columns,mutateActive}:Props){
 const [rows,setRows]=useState<Record<string,unknown>[]>([]);
 const [search,setSearch]=useState("");
 const [error,setError]=useState("");
 const load=useCallback(async()=>{try{const sep=endpoint.includes("?")?"&":"?";setRows(await api<Record<string,unknown>[]>(`${endpoint}${search?`${sep}search=${encodeURIComponent(search)}`:""}`))}catch(caught){setError(caught instanceof Error?caught.message:"Unable to load records")}},[endpoint,search]);
 useEffect(()=>{const timer=window.setTimeout(()=>{void load()},0);return()=>window.clearTimeout(timer)},[load]);
 async function toggle(row:Record<string,unknown>){if(!confirm(`${row.active?"Disable":"Restore"} this product?`))return;try{await api(`/api/v1/admin/products/${String(row.id)}`,{method:"PATCH",body:JSON.stringify({active:!row.active})});await load()}catch(caught){setError(caught instanceof Error?caught.message:"Unable to update record")}}
 return <main className="min-h-screen bg-[#F6F8F4] px-5 py-10"><section className="mx-auto max-w-6xl"><h1 className="text-4xl font-semibold">{title}</h1><div className="mt-6 flex gap-2"><input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search records" className="h-12 flex-1 rounded-lg border px-4"/><button onClick={()=>void load()} className="rounded-lg bg-[#103B2B] px-5 font-bold text-white">Search</button></div>{error&&<p className="mt-4 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}<div className="mt-6 overflow-x-auto rounded-2xl border bg-white"><table className="w-full text-left text-sm"><thead><tr>{columns.map(column=><th key={column} className="border-b px-4 py-3 text-xs uppercase text-stone-500">{column}</th>)}{mutateActive&&<th className="border-b px-4 py-3">Action</th>}</tr></thead><tbody>{rows.map((row,index)=><tr key={String(row.id||index)}>{columns.map(column=><td key={column} className="border-b px-4 py-3">{typeof row[column]==="boolean"?row[column]?"Active":"Hidden":String(row[column]??"-").slice(0,80)}</td>)}{mutateActive&&<td className="border-b px-4 py-3"><button onClick={()=>void toggle(row)} className={row.active?"text-red-700":"text-green-700"}>{row.active?"Disable":"Restore"}</button></td>}</tr>)}</tbody></table>{!rows.length&&!error&&<p className="p-10 text-center text-stone-500">No records found.</p>}</div></section></main>
}
