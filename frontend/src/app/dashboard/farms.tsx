"use client";
import { useEffect, useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { MapPin, Plus, Sprout, Trash2 } from "lucide-react";

type Crop = { id:string; name:string; status:string };
type Farm = { id:string; name:string; city:string; province:string; areaDecimal:string; crops:Crop[] };
const base="/api/v1/farms";
const button="flex items-center justify-center gap-2 rounded-xl bg-[#174937] px-4 py-3 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50";
const field="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm";
const stages=["PLANNED","SOWN","GROWING","HARVESTED","FAILED"];

export default function Farms(){
  const [farms,setFarms]=useState<Farm[]>();
  const [edit,setEdit]=useState<Farm|null>();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  useEffect(()=>{
    const controller=new AbortController();
    api<Farm[]>(base,{signal:controller.signal}).then(setFarms).catch(e=>{
      if(!controller.signal.aborted) setError(e.message);
    });
    return ()=>controller.abort();
  },[]);
  async function save(path:string,method:string,data?:object){
    setBusy(true);
    setError("");
    try{
      setFarms(await api<Farm[]>(base+path,{method,body:JSON.stringify(data)}));
      return true;
    }catch(e){
      setError(e instanceof Error?e.message:"Unable to save");
      return false;
    }finally{setBusy(false)}
  }
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const data=Object.fromEntries(new FormData(e.currentTarget));
    if(await save(edit?"/"+edit.id:"",edit?"PUT":"POST",{...data,areaDecimal:Number(data.areaDecimal)})) setEdit(undefined);
  }
  if(!farms) return <p role="status">{error||"Loading farms…"}</p>;
  const crops=farms.flatMap(f=>f.crops);
  const acres=farms.reduce((sum,f)=>sum+Number(f.areaDecimal),0);
  return <section id="farms" className="mx-auto max-w-5xl space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div><p className="text-xs font-bold uppercase tracking-widest text-green-700">Farm management</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight">My farms</h1></div>
      <button className={button} onClick={()=>setEdit(null)}><Plus size={17}/> Add farm</button>
    </header>
    <div className="grid grid-cols-3 gap-3 rounded-3xl bg-[#143f30] p-5 text-white md:p-8">
      {[["Farms",farms.length],["Total acres",Number(acres.toFixed(3))],["Active crops",crops.filter(c=>["SOWN","GROWING"].includes(c.status)).length]].map(([label,value])=>
        <div key={label}><div className="text-xs text-lime-100 md:text-sm">{label}</div><div className="mt-2 text-2xl font-semibold md:text-4xl">{value}</div></div>)}
    </div>
    {error&&<p role="alert" className="sticky top-2 rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}
    {edit!==undefined&&<form key={edit?.id||"new"} onSubmit={submit} className="grid gap-4 rounded-2xl border border-green-200 bg-white p-6 sm:grid-cols-2">
      <h2 className="text-xl font-semibold sm:col-span-2">{edit?"Edit farm":"New farm"}</h2>
      {(["name","city","province","areaDecimal"] as const).map((key,i)=>
        <label key={key} className="text-sm">{["Farm name","City","Province","Area in acres"][i]}
          <input className={field} required name={key} defaultValue={edit?.[key]} maxLength={100} type={i===3?"number":"text"} min="0.001" step="0.001"/>
        </label>)}
      <button disabled={busy} className={button}>Save farm</button><button type="button" onClick={()=>setEdit(undefined)}>Cancel</button>
    </form>}
    {!farms.length&&edit===undefined&&<p>Add your first farm to start tracking crops.</p>}
    {farms.map(f=>{
      const path="/"+f.id;
      return <article key={f.id} className="space-y-5 rounded-3xl border border-stone-200 bg-white p-5 md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="break-words text-xl font-semibold">{f.name}</h2>
          <p className="mt-1 flex items-center gap-1 text-sm text-stone-600"><MapPin size={15}/>{f.city}, {f.province} · {f.areaDecimal} acres</p></div>
          <div className="flex gap-4 text-sm font-semibold">
            <button onClick={()=>{setEdit(f); window.scrollTo(0,0)}}>Edit farm</button>
            {!f.crops.length&&<button disabled={busy} className="text-red-700" onClick={()=>{if(confirm("Delete "+f.name+"?")) void save(path,"DELETE")}}>Delete farm</button>}
          </div>
        </div>
        {f.crops.map(c=><div key={c.id} className="flex flex-wrap items-center gap-3 border-t border-stone-100 pt-4">
          <Sprout className="text-green-700"/><span className="mr-auto font-medium">{c.name}</span>
          <select disabled={busy} aria-label={c.name+" stage"} className="rounded-lg bg-lime-50 p-2 text-sm" value={c.status}
            onChange={e=>save(path+"/crops/"+c.id,"PUT",{name:c.name,status:e.target.value})}>
            {stages.map(s=><option key={s} value={s}>{s[0]+s.slice(1).toLowerCase()}</option>)}
          </select>
          <button disabled={busy} aria-label={"Remove "+c.name} onClick={()=>{if(confirm("Remove "+c.name+"?")) void save(path+"/crops/"+c.id,"DELETE")}}><Trash2 size={17}/></button>
        </div>)}
        <form className="flex flex-wrap gap-2" onSubmit={async e=>{
          e.preventDefault();
          const form=e.currentTarget;
          if(await save(path+"/crops","POST",{name:new FormData(form).get("name"),status:"PLANNED"})) form.reset();
        }}>
          <input name="name" required maxLength={100} placeholder="Crop name" aria-label="Crop name" className={field+" min-w-32 flex-1"}/>
          <button className={button} disabled={busy}>Add crop</button>
        </form>
      </article>
    })}
  </section>;
}
