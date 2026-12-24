"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";

type Expert={id:string;specialization:string;user:{id:string;profile?:{fullName:string}}};
type Consultation={id:string;topic:string;subject?:string;status:string;scheduledAt:string|null;expertResponse?:string|null;rejectionReason?:string|null;description?:string;cropName?:string|null;imageUrl?:string|null};

export default function ConsultationsPage(){
 const {user}=useAuth();
 const [experts,setExperts]=useState<Expert[]>([]);
 const [items,setItems]=useState<Consultation[]>([]);
 const [error,setError]=useState("");
 const [referral,setReferral]=useState({subject:"",report:""});
 useEffect(()=>{const timer=window.setTimeout(()=>{const query=new URLSearchParams(window.location.search);setReferral({subject:query.get("subject")||"",report:query.get("report")||""})},0);return()=>window.clearTimeout(timer)},[]);
 async function load(){
  try{
   setItems(await api<Consultation[]>("/api/v1/consultations"));
   setExperts(await api<Expert[]>("/api/v1/consultations/experts"));
  }catch(caught){setError(caught instanceof Error?caught.message:"Unable to load consultations")}
 }
 useEffect(()=>{const timer=window.setTimeout(()=>{void load()},0);return()=>window.clearTimeout(timer)},[]);
 async function request(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();const form=new FormData(event.currentTarget);
  try{
   await api("/api/v1/consultations/request",{method:"POST",body:JSON.stringify({expertId:form.get("expertId"),subject:form.get("subject"),description:form.get("description"),cropName:form.get("cropName"),diseaseReportId:form.get("diseaseReportId")||undefined,scheduledAt:new Date(String(form.get("scheduledAt"))).toISOString()})});
   await load();setError("");
  }catch(caught){setError(caught instanceof Error?caught.message:"Unable to request consultation")}
 }
 async function status(id:string,next:string,recommendation?:string,rejectionReason?:string){
  try{await api(`/api/v1/consultations/${id}/status`,{method:"PATCH",body:JSON.stringify({status:next,expertResponse:recommendation,rejectionReason})});await load()}catch(caught){setError(caught instanceof Error?caught.message:"Unable to update consultation")}
 }
 async function cancel(id:string){try{await api(`/api/v1/consultations/${id}/cancel`,{method:"PATCH"});await load()}catch(caught){setError(caught instanceof Error?caught.message:"Unable to cancel consultation")}}

 return (
  <main className="min-h-screen bg-[#F6F8F4] px-5 py-10">
   <section className="mx-auto max-w-5xl">
    <h1 className="text-4xl font-semibold">{user?.role==="EXPERT"?"Consultation requests":"Expert consultations"}</h1>
    {error&&<p className="mt-5 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
    {user?.role==="FARMER"&&<form onSubmit={request} className="mt-6 grid gap-4 rounded-2xl bg-white p-6 md:grid-cols-2">
     <select name="expertId" required className="h-12 rounded-lg border px-3"><option value="">Select expert</option>{experts.map(expert=><option key={expert.id} value={expert.user.id}>{expert.user.profile?.fullName||"Verified expert"} · {expert.specialization}</option>)}</select>
     <input name="subject" required defaultValue={referral.subject} placeholder="Subject" className="h-12 rounded-lg border px-3"/>
     <input name="cropName" placeholder="Relevant crop" className="h-12 rounded-lg border px-3"/>
     <input name="scheduledAt" required type="datetime-local" className="h-12 rounded-lg border px-3"/>
     <input name="diseaseReportId" defaultValue={referral.report} placeholder="Optional AI report ID" className="h-12 rounded-lg border px-3"/>
     <textarea name="description" required minLength={10} placeholder="Describe the agricultural problem" className="rounded-lg border p-3 md:col-span-2"/>
     <button className="rounded-lg bg-[#123D2B] px-5 py-3 font-bold text-white md:col-span-2">Request consultation</button>
    </form>}
    <div className="mt-8 space-y-4">{items.map(item=><article key={item.id} className="rounded-2xl border bg-white p-6">
     <div className="flex flex-wrap justify-between gap-3"><div><h2 className="text-xl font-semibold">{item.subject||item.topic}</h2><p className="mt-1 text-sm text-stone-500">{item.cropName?`${item.cropName} · `:""}{item.scheduledAt?new Date(item.scheduledAt).toLocaleString("en-PK",{timeZone:"Asia/Karachi"}):"No appointment time"}</p></div><span className="rounded-full bg-lime-100 px-3 py-1 text-xs font-bold text-green-800">{item.status}</span></div>
     {item.description&&<p className="mt-4 text-sm leading-6 text-stone-600">{item.description}</p>}
     {item.imageUrl&&<img src={item.imageUrl} alt="Crop problem" className="mt-4 h-48 w-full max-w-md rounded-xl object-cover"/>}
     {item.expertResponse&&<div className="mt-4 rounded-lg bg-green-50 p-4"><p className="text-xs font-bold text-green-800">Expert recommendation</p><p className="mt-2 text-sm">{item.expertResponse}</p></div>}
     {item.rejectionReason&&<p className="mt-3 text-sm text-red-700">Reason: {item.rejectionReason}</p>}
     {user?.role==="FARMER"&&["PENDING","ACCEPTED"].includes(item.status)&&<button onClick={()=>void cancel(item.id)} className="mt-4 text-sm font-bold text-red-700">Cancel consultation</button>}
     {user?.role==="EXPERT"&&item.status==="PENDING"&&<div className="mt-5 flex flex-wrap gap-3"><button onClick={()=>void status(item.id,"ACCEPTED")} className="rounded-lg bg-[#123D2B] px-4 py-2 font-bold text-white">Accept</button><button onClick={()=>{const reason=window.prompt("Rejection reason");if(reason)void status(item.id,"REJECTED",undefined,reason)}} className="rounded-lg border border-red-300 px-4 py-2 font-bold text-red-700">Reject</button></div>}
     {user?.role==="EXPERT"&&item.status==="ACCEPTED"&&<div className="mt-5 flex flex-wrap gap-3"><textarea id={`recommendation-${item.id}`} placeholder="Consultation notes and recommendation" className="min-h-24 flex-1 rounded-lg border p-3"/><button onClick={()=>{const value=(document.getElementById(`recommendation-${item.id}`) as HTMLTextAreaElement)?.value;void status(item.id,"COMPLETED",value)}} className="h-12 rounded-lg bg-[#123D2B] px-4 font-bold text-white">Complete consultation</button></div>}
    </article>)}
    {!items.length&&<p className="mt-8 rounded-2xl border border-dashed p-10 text-center text-stone-500">No consultations found.</p>}
   </div>
   </section>
  </main>
 );
}
