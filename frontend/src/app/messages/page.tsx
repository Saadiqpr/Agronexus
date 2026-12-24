"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useSocket } from "@/providers/socket-provider";

type Participant = { user: { id: string; role: string; profile?: { fullName: string } } };
type Conversation = { id: string; participants: Participant[]; messages?: { body: string; createdAt: string }[] };
type Message = { id: string; conversationId: string; body: string; senderId: string; createdAt: string };

export default function MessagesPage() {
  const socket = useSocket();
  const endRef = useRef<HTMLDivElement>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      api<Conversation[]>("/api/v1/messages/conversations").then(setConversations).catch((caught) => setError(caught instanceof Error ? caught.message : "Unable to load conversations"));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!socket) return;
    const received = (message: Message) => {
      if (message.conversationId === conversation?.id) setMessages((current) => current.some((item) => item.id === message.id) ? current : [...current, message]);
    };
    socket.on("message:received", received);
    return () => { socket.off("message:received", received); };
  }, [socket, conversation?.id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function openConversation(item: Conversation) {
    if (conversation) socket?.emit("conversation:leave", conversation.id);
    setConversation(item);
    setMessages([]);
    setError("");
    try {
      const history = await api<Message[]>(`/api/v1/messages/conversations/${item.id}/messages`);
      setMessages(history);
      socket?.emit("conversation:join", item.id);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load messages");
    }
  }

  async function send() {
    if (!conversation || !body.trim()) return;
    try {
      await api(`/api/v1/messages/conversations/${conversation.id}/messages`, {
        method: "POST",
        body: JSON.stringify({ body }),
      });
      setBody("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to send message");
    }
  }

  return (
    <main className="grid min-h-screen bg-[#F6F8F4] md:grid-cols-[320px_1fr]">
      <aside className="border-b bg-white p-5 md:border-b-0 md:border-r">
        <a href="/dashboard" className="font-bold text-[#123D2B]">AgroNexus</a>
        <h1 className="mt-8 text-2xl font-semibold">Messages</h1>
        <div className="mt-5 space-y-2">
          {conversations.map((item) => (
            <button key={item.id} onClick={() => void openConversation(item)} className={`w-full rounded-xl border p-4 text-left ${conversation?.id === item.id ? "border-green-700 bg-green-50" : "bg-white"}`}>
              <p className="font-semibold">{item.participants.map((participant) => participant.user.profile?.fullName || participant.user.role).join(" · ")}</p>
              <p className="mt-1 truncate text-sm text-stone-500">{item.messages?.[0]?.body || "Start a conversation"}</p>
            </button>
          ))}
        </div>
      </aside>
      <section className="flex min-h-[600px] flex-col p-5 md:p-8">
        <h2 className="text-xl font-semibold">{conversation ? "Conversation" : "Select a conversation"}</h2>
        {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="mt-5 flex-1 space-y-3 overflow-auto">
          {messages.map((message) => (
            <div key={message.id} className="max-w-lg rounded-xl bg-white p-3 shadow-sm">
              <p>{message.body}</p>
              <p className="mt-1 text-xs text-stone-400">{new Date(message.createdAt).toLocaleTimeString()}</p>
            </div>
          ))}
          <div ref={endRef} />
        </div>
        {conversation && (
          <div className="flex gap-3 pt-4">
            <input value={body} onChange={(event) => setBody(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void send(); }} placeholder="Write a message" className="h-12 flex-1 rounded-lg border px-4" />
            <button onClick={() => void send()} className="rounded-lg bg-[#123D2B] px-5 font-bold text-white">Send</button>
          </div>
        )}
      </section>
    </main>
  );
}
