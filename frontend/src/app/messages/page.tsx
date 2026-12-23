"use client";

import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { api } from "@/lib/api";

type Conversation={id:string;participants:{user:{id:string;role:string;profile?:{fullName:string}}}[]};
type Message={id:string;body:string;senderId:string;createdAt:string};

export default function MessagesPage(){
 const [conversations,setConversations]=useState<Conversation[]>([]);const [conversation,setConversation]=useState<Conversation|null>(null);const [messages,setMessages]=useState<Message[]>([]);const [body,setBody]=useState("");
 useEffect(()=>{const timer=window.setTimeout(()=>{api<Conversation[]>("/api/v1/messages/conversations").then(setConversations).catch(()=>setConversations([]))},0);return()=>window.clearTimeout(timer)},[]);
 async function open(item:Conversation){setConversation(item);setMessages(await api<Message[]>(`/api/v1/messages/conversations/${item.id}/messages`));const socket=io("http://localhost:5000",{withCredentials:true});socket.emit("conversation:join",item.id);socket.on("message:received",(message:Message)=>setMessages(current=>[...current,message]));}
 async function send(){if(!conversation||!body.trim())return;await api(`/api/v1/messages/conversations/${conversation.id}/messages`,{method:"POST",body:JSON.stringify({body})});setBody("")}
 return <main className="grid min-h-screen grid-cols-[320px_1fr] bg-[#F6F8F4]"><aside className="border-r bg-white p-5"><a href="/dashboard" className="font-bold text-[#123D2B]">AgroNexus</a><h1 className="mt-8 text-2xl font-semibold">Messages</h1><div className="mt-5 space-y-2">{conversations.map(c=><button key={c.id} onClick={()=>void open(c)} className="w-full rounded-xl border p-4 text-left">{c.participants.map(p=>p.user.profile?.fullName||p.user.role).join(" · ")}</button>)}</div></aside><section className="flex flex-col p-6"><h1 className="text-xl font-semibold">{conversation?"Conversation":"Select a conversation"}</h1><div className="mt-5 flex-1 space-y-3 overflow-auto">{messages.map(m=><div key={m.id} className="max-w-lg rounded-xl bg-white p-3 shadow-sm">{m.body}</div>)}</div>{conversation&&<div className="flex gap-3"><input value={body} onChange={e=>setBody(e.target.value)} placeholder="Write a message" className="h-12 flex-1 rounded-lg border px-4"/><button onClick={()=>void send()} className="rounded-lg bg-[#123D2B] px-5 font-bold text-white">Send</button></div>}</section></main>
}
