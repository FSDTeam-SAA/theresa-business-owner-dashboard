import { io, type Socket } from "socket.io-client";
import { getApiUrl } from "@/lib/api-url";

/**
 * Push-only Socket.IO client (see the API's docs/realtime.md). The client never
 * emits; the server sends small signals and the app refetches over REST.
 *
 * Only the access token goes over the socket (`auth.token`). Reconnects are
 * managed here (not by socket.io) so every attempt can use a fresh token: the
 * server drops the socket when the token expires and emits `unauthorized`
 * before refusing a bad one.
 *
 * Identical copies live in every frontend that uses the realtime API.
 */

export type NotificationPayload = {
  _id: string;
  readAt?: string | null;
  [key: string]: unknown;
};

export type RealtimeEvent =
  | { name: "notification"; payload: NotificationPayload }
  | { name: "message"; payload: { engagementId: string } }
  | { name: "support"; payload: { userId: string } }
  | {
      name: "engagement";
      payload: { engagementId: string; kind: string };
    };

export const REALTIME_EVENT_NAMES = [
  "notification",
  "message",
  "support",
  "engagement",
] as const;

export type RealtimeOptions = {
  origin: string;
  /** Resolves the current access token, or null when signed out. */
  getToken: () => Promise<string | null | undefined>;
  onEvent: (event: RealtimeEvent) => void;
  onStatus?: (connected: boolean) => void;
  baseDelayMs?: number;
  maxDelayMs?: number;
  /** Consecutive failed attempts before giving up. */
  maxFailures?: number;
};

export type RealtimeClient = {
  start: () => void;
  stop: () => void;
};

/** The socket lives at the API origin, not under `/api/v1`. */
export function getSocketOrigin(): string {
  return new URL(getApiUrl()).origin;
}

export function createRealtime(options: RealtimeOptions): RealtimeClient {
  const {
    origin,
    getToken,
    onEvent,
    onStatus,
    baseDelayMs = 1_000,
    maxDelayMs = 30_000,
    maxFailures = 6,
  } = options;

  let socket: Socket | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running = false;
  let failures = 0;
  // Bumped on every (re)connect/stop so late events from an old socket are ignored.
  let generation = 0;
  let connected = false;

  function setConnected(value: boolean) {
    if (connected === value) return;
    connected = value;
    onStatus?.(value);
  }

  function teardown() {
    generation += 1;
    if (timer) clearTimeout(timer);
    timer = undefined;
    if (socket) {
      socket.removeAllListeners();
      socket.disconnect();
      socket = null;
    }
    setConnected(false);
  }

  function scheduleReconnect(immediate = false) {
    if (!running || timer) return;
    if (failures >= maxFailures) return;
    const delay = immediate
      ? baseDelayMs
      : Math.min(baseDelayMs * 2 ** Math.max(failures - 1, 0), maxDelayMs);
    timer = setTimeout(() => {
      timer = undefined;
      void connect();
    }, delay);
  }

  function fail() {
    failures += 1;
    if (socket) {
      socket.removeAllListeners();
      socket.disconnect();
      socket = null;
    }
    setConnected(false);
    scheduleReconnect();
  }

  async function connect() {
    if (!running) return;
    const attempt = ++generation;
    let token: string | null | undefined;
    try {
      token = await getToken();
    } catch {
      token = null;
    }
    if (!running || attempt !== generation) return;
    if (!token) {
      fail();
      return;
    }

    const next = io(origin, {
      auth: { token },
      transports: ["websocket"],
      reconnection: false,
    });
    socket = next;
    const live = () => running && attempt === generation && socket === next;

    next.on("connect", () => {
      if (!live()) return;
      failures = 0;
      setConnected(true);
    });
    next.on("disconnect", () => {
      if (!live()) return;
      next.removeAllListeners();
      socket = null;
      setConnected(false);
      // Token expiry / server restart: come back with a fresh token.
      scheduleReconnect(true);
    });
    next.on("unauthorized", () => {
      if (live()) fail();
    });
    next.on("too_many_connections", () => {
      if (live()) fail();
    });
    next.on("connect_error", () => {
      if (live()) fail();
    });
    for (const name of REALTIME_EVENT_NAMES) {
      next.on(name, (payload: unknown) => {
        if (!live() || !payload || typeof payload !== "object") return;
        onEvent({ name, payload } as RealtimeEvent);
      });
    }
  }

  return {
    start() {
      if (running) return;
      running = true;
      failures = 0;
      void connect();
    },
    stop() {
      running = false;
      teardown();
    },
  };
}
