"use client";

import { useEffect, useRef, useState } from "react";
import * as signalR from "@microsoft/signalr";
import { appConfig } from "@/lib/config";
import { useAuthStore } from "@/store/auth-store";

export const usePresenceHub = () => {
  const accessToken = useAuthStore((state) => state.accessToken);
  const [connected, setConnected] = useState(false);
  const connectionRef = useRef<signalR.HubConnection | null>(null);

  useEffect(() => {
    if (!accessToken) return;

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(`${appConfig.signalrUrl}/hubs/presence`, {
        accessTokenFactory: () => accessToken,
      })
      .withAutomaticReconnect()
      .build();

    connectionRef.current = connection;

    connection
      .start()
      .then(() => setConnected(true))
      .catch(() => setConnected(false));

    return () => {
      setConnected(false);
      void connection.stop();
    };
  }, [accessToken]);

  return {
    connected,
    connection: connectionRef.current,
  };
};
