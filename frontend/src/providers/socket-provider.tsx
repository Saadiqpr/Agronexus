"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { useAuth } from "./auth-provider";

const SocketContext = createContext<Socket | null>(null);

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  useEffect(() => {
    if (!user) {
      const timer = window.setTimeout(() => setSocket(null), 0);
      return () => window.clearTimeout(timer);
    }
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
    const connection = io(backendUrl, { withCredentials: true, reconnection: true });
    const timer = window.setTimeout(() => setSocket(connection), 0);
    return () => {
      window.clearTimeout(timer);
      connection.disconnect();
    };
  }, [user]);
  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>;
}

export function useSocket() {
  return useContext(SocketContext);
}
