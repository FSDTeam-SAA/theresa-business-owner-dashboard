"use client";

import { useQueryClient } from "@tanstack/react-query";
import { getSession, useSession } from "next-auth/react";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { createRealtimeSync } from "@/lib/realtime-sync";
import { createRealtime, getSocketOrigin } from "@/lib/socket";

const RealtimeContext = createContext(false);

/** True while the push socket is connected (false outside the provider). */
export function useRealtimeConnected() {
  return useContext(RealtimeContext);
}

/** The session endpoint refreshes the access token server-side when needed. */
async function currentAccessToken() {
  const session = await getSession();
  if (!session || session.error) return null;
  return session.accessToken || null;
}

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { status } = useSession();
  const queryClient = useQueryClient();
  const [connected, setConnected] = useState(false);
  const authenticated = status === "authenticated";

  useEffect(() => {
    if (!authenticated) return;
    let origin: string;
    try {
      origin = getSocketOrigin();
    } catch {
      return; // API URL not configured: REST polling keeps working.
    }
    const sync = createRealtimeSync(queryClient);
    const client = createRealtime({
      origin,
      getToken: currentAccessToken,
      onEvent: sync.handle,
      onStatus: setConnected,
    });
    client.start();
    return () => {
      client.stop();
      sync.dispose();
      setConnected(false);
    };
  }, [authenticated, queryClient]);

  return (
    <RealtimeContext.Provider value={authenticated && connected}>
      {children}
    </RealtimeContext.Provider>
  );
}
