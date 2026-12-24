"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Mic, MicOff, Volume2, Trash2 } from "lucide-react";
import { api } from "@/lib/api";

type SpeechRecognitionType = {
  lang:string; continuous:boolean; interimResults:boolean;
  start():void; stop():void;
  onresult:(event:{results:ArrayLike<{0:{transcript:string};isFinal:boolean}>})=>void;
  onerror:(event:{error:string})=>void;
  onend:()=>void;
};

export default function VoiceAssistantPage(){
 const router=useRouter();
 const recognitionRef=useRef<SpeechRecognitionType|null>(null);
 const [state,setState]=useState<"idle"|"listening"|"processing"|"responding"|"error">("idle");
 const [transcript,setTranscript]=useState("");
 const [response,setResponse]=useState("");
 const [history,setHistory]=useState<{role:"user"|"assistant";text:string}[]>([]);
 const [input,setInput]=useState("");
 const [muted,setMuted]=useState(false);

 const process=useCallback(async(text:string)=>{
  if(!text.trim())return;
  setState("processing");setHistory(v=>[...v,{role:"user",text}]);setTranscript(text);
  try{
   const data=await api<{message:string;route?:string}>("/api/v1/assistant/intent",{method:"POST",body:JSON.stringify({text})});
   setResponse(data.message);setHistory(v=>[...v,{role:"assistant",text:data.message}]);setState("responding");
   if(!muted&&"speechSynthesis" in window)window.speechSynthesis.speak(new SpeechSynthesisUtterance(data.message));
   if(data.route)window.setTimeout(()=>router.push(data.route!),300);
  }catch(e){setState("error");setResponse(e instanceof Error?e.message:"Unable to process command")}
 },[muted,router]);
 useEffect(()=>{
  const constructor=(window as unknown as {SpeechRecognition?:new()=>SpeechRecognitionType;webkitSpeechRecognition?:new()=>SpeechRecognitionType}).SpeechRecognition || (window as unknown as {webkitSpeechRecognition?:new()=>SpeechRecognitionType}).webkitSpeechRecognition;
  if(!constructor)return;
  const recognition=new constructor();recognition.lang="en-US";recognition.continuous=false;recognition.interimResults=true;
  recognition.onresult=(event)=>{const text=event.results[0]?.[0]?.transcript||"";setTranscript(text);if(event.results[0]?.isFinal)void process(text)};
  recognition.onerror=(event)=>{setState("error");setTranscript(`Microphone error: ${event.error}`)};
  recognition.onend=()=>setState(current=>current==="listening"?"idle":current);
  recognitionRef.current=recognition;
  return()=>recognition.stop();
 },[process]);
 function listen(){if(!recognitionRef.current){setState("error");setTranscript("Speech recognition is not supported in this browser.");return}setTranscript("");setState("listening");recognitionRef.current.start()}
 return <main className="min-h-screen bg-[#F6F8F4] px-5 py-10"><section className="mx-auto max-w-4xl"><div className="rounded-3xl bg-[#123D2B] p-6 text-white md:p-8"><div className="flex items-center justify-between"><div><p className="text-sm text-lime-300">AgroNexus assistant</p><h1 className="mt-2 text-3xl font-semibold">English voice assistant</h1></div><button onClick={()=>{window.speechSynthesis?.cancel();setMuted(!muted)}} className="rounded-full border border-white/20 p-3" aria-label="Mute spoken responses"><Volume2 size={18}/></button></div><div className="mt-8 flex justify-center"><button onClick={listen} className={`grid h-28 w-28 place-items-center rounded-full ${state==="listening"?"animate-pulse bg-red-500":"bg-lime-300 text-green-950"}`}>{state==="listening"?<MicOff size={36}/>:<Mic size={36}/>}</button></div><p className="mt-5 text-center text-sm text-white/70">{state==="listening"?"Listening…":state==="processing"?"Processing…":transcript||"Tap the microphone and speak"}</p>{response&&<div className="mt-6 rounded-2xl bg-white/10 p-5"><p className="text-xs uppercase tracking-widest text-lime-300">Response</p><p className="mt-2">{response}</p></div>}<div className="mt-6 flex gap-2"><input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){void process(input);setInput("")}}} placeholder="Or type a command" className="h-12 flex-1 rounded-lg px-4 text-green-950"/><button onClick={()=>{if(input){void process(input);setInput("")}}} className="rounded-lg bg-white px-5 font-bold text-green-950">Send</button></div></div><div className="mt-6 flex flex-wrap gap-2">{["Open marketplace","How many farms do I have","What is the weather in Lahore","Show pending orders","Open disease detection","Open agricultural experts"].map(c=><button key={c} onClick={()=>void process(c)} className="rounded-full border border-green-200 bg-white px-4 py-2 text-sm">{c}</button>)}</div><div className="mt-6"><div className="flex items-center justify-between"><h2 className="text-xl font-semibold">Conversation</h2><button onClick={()=>{setHistory([]);setTranscript("");setResponse("")}} className="flex items-center gap-1 text-sm text-red-700"><Trash2 size={14}/>Clear</button></div><div className="mt-3 space-y-2">{history.map((item,i)=><div key={i} className={`rounded-xl p-3 ${item.role==="user"?"ml-20 bg-white":"mr-20 bg-green-100"}`}><p className="text-xs font-bold uppercase text-stone-500">{item.role}</p><p className="mt-1">{item.text}</p></div>)}</div></div></section></main>
}
