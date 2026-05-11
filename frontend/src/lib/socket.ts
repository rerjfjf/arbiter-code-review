"use client";

import { io, type Socket } from "socket.io-client";
import type { ArbiterResult } from "@/types/arbiter";

export type ServerToClientEvents = {
  "arbiter:result": (payload: ArbiterResult) => void;
};

let socket: Socket<ServerToClientEvents> | null = null;

export function getSocket() {
  if (!socket) {
    socket = io("http://localhost:3000", {
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 600,
      reconnectionDelayMax: 4000,
      timeout: 8000,
      transports: ["websocket", "polling"],
    });
  }

  return socket;
}
