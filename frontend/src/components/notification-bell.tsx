"use client";

import { useEffect, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { api } from "@/lib/api";
import { useSocket } from "@/providers/socket-provider";

type Notification = { id: string; type: string; title: string; message: string; readAt: string | null; createdAt: string };

export function NotificationBell() {
  const socket = useSocket();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);

  async function load() {
    try {
      setItems(await api<Notification[]>("/api/v1/notifications"));
    } catch {
      setItems([]);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    if (!socket) return () => window.clearTimeout(timer);
    const refresh = () => { void load(); };
    socket.on("notification", refresh);
    return () => { window.clearTimeout(timer); socket.off("notification", refresh); };
  }, [socket]);

  async function markRead(id: string) {
    await api(`/api/v1/notifications/${id}/read`, { method: "PATCH" });
    await load();
  }

  async function markAll() {
    await api("/api/v1/notifications/read-all", { method: "POST" });
    await load();
  }

  const unread = items.filter((item) => !item.readAt).length;
  return (
    <div className="relative">
      <button aria-label="Notifications" onClick={() => setOpen(!open)} className="relative rounded-full border border-stone-200 p-2">
        <Bell size={18} />
        {unread > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">{unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-3 w-[340px] rounded-2xl border border-stone-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <strong>Notifications</strong>
            <button onClick={() => void markAll()} className="flex items-center gap-1 text-xs font-bold text-[#237A4B]"><CheckCheck size={14} />Mark all read</button>
          </div>
          <div className="max-h-96 overflow-auto">
            {items.map((item) => (
              <button key={item.id} onClick={() => void markRead(item.id)} className={`w-full border-b px-4 py-3 text-left ${item.readAt ? "bg-white" : "bg-green-50"}`}>
                <p className="text-sm font-semibold">{item.title}</p>
                <p className="mt-1 text-xs text-stone-600">{item.message}</p>
                <p className="mt-1 text-[10px] text-stone-400">{new Date(item.createdAt).toLocaleString()}</p>
              </button>
            ))}
            {!items.length && <p className="p-6 text-center text-sm text-stone-500">No notifications</p>}
          </div>
        </div>
      )}
    </div>
  );
}
