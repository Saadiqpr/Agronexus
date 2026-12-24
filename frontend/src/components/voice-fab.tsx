"use client";
import { useRouter } from "next/navigation";
import { Mic } from "lucide-react";
export function VoiceFab(){
 const router=useRouter();
 return <button onClick={()=>router.push("/voice-assistant")} aria-label="Open voice assistant" className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#123D2B] text-lime-300 shadow-xl"><Mic size={24}/></button>
}
