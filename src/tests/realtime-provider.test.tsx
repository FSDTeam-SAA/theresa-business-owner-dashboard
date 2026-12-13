import { act, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { EventEmitter } from "events";
import { getSession, useSession } from "next-auth/react";
import { io } from "socket.io-client";
import {
  RealtimeProvider,
  useRealtimeConnected,
} from "@/Providers/RealtimeProvider";
import { queryKeys } from "@/lib/query-keys";
import { useMessagesInbox } from "@/features/messages/api";

const mockSockets: (EventEmitter & { disconnect: jest.Mock })[] = [];

jest.mock("socket.io-client", () => ({
  io: jest.fn(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const socket = new (require("events").EventEmitter)();
    socket.disconnect = jest.fn();
    mockSockets.push(socket);
    return socket;
  }),
}));
jest.mock("next-auth/react", () => ({
  useSession: jest.fn(),
  getSession: jest.fn(),
}));
jest.mock("@/lib/http", () => ({
  ...jest.requireActual("@/lib/http"),
  getData: jest.fn().mockResolvedValue({
    supportThread: { title: "Support", lastMessage: null },
    engagements: [],
  }),
}));

const ioMock = jest.mocked(io);
const sessionMock = jest.mocked(useSession);
const getSessionMock = jest.mocked(getSession);

function Status() {
  return <p>{useRealtimeConnected() ? "live" : "offline"}</p>;
}

function Inbox() {
  useMessagesInbox();
  return null;
}

function renderProvider(client = new QueryClient()) {
  return {
    client,
    ...render(
      <QueryClientProvider client={client}>
        <RealtimeProvider>
          <Status />
          <Inbox />
        </RealtimeProvider>
      </QueryClientProvider>,
    ),
  };
}

const flush = () => act(async () => {});

function pollMs(client: QueryClient) {
  const observer = client.getQueryCache().find({ queryKey: queryKeys.inbox })
    ?.observers[0];
  return observer?.options.refetchInterval;
}

beforeEach(() => {
  jest.useFakeTimers();
  mockSockets.length = 0;
  ioMock.mockClear();
  process.env.NEXT_PUBLIC_API_URL = "https://api.example.com/api/v1";
  getSessionMock.mockResolvedValue({
    accessToken: "access-1",
    user: { id: "u1" },
  } as never);
});
afterEach(() => jest.useRealTimers());

it("does not connect while unauthenticated", async () => {
  sessionMock.mockReturnValue({ status: "unauthenticated" } as never);
  renderProvider();
  await flush();
  expect(ioMock).not.toHaveBeenCalled();
  expect(screen.getByText("offline")).toBeInTheDocument();
});

it("connects at the API origin with the access token once authenticated", async () => {
  sessionMock.mockReturnValue({ status: "authenticated" } as never);
  renderProvider();
  await flush();
  expect(ioMock).toHaveBeenCalledWith(
    "https://api.example.com",
    expect.objectContaining({ auth: { token: "access-1" } }),
  );
});

it("reconnects with a fresh token after unauthorized", async () => {
  sessionMock.mockReturnValue({ status: "authenticated" } as never);
  renderProvider();
  await flush();
  getSessionMock.mockResolvedValue({
    accessToken: "access-2",
    user: { id: "u1" },
  } as never);
  act(() => {
    mockSockets[0].emit("unauthorized");
  });
  await act(async () => {
    await jest.advanceTimersByTimeAsync(2_000);
  });
  expect(ioMock).toHaveBeenCalledTimes(2);
  expect(ioMock.mock.calls[1][1]).toMatchObject({
    auth: { token: "access-2" },
  });
});

it("switches message polling by connection state", async () => {
  sessionMock.mockReturnValue({ status: "authenticated" } as never);
  const { client } = renderProvider();
  await flush();
  expect(screen.getByText("offline")).toBeInTheDocument();
  expect(pollMs(client)).toBe(15_000);

  act(() => {
    mockSockets[0].emit("connect");
  });
  expect(screen.getByText("live")).toBeInTheDocument();
  expect(pollMs(client)).toBe(60_000);

  act(() => {
    mockSockets[0].emit("disconnect", "transport close");
  });
  expect(screen.getByText("offline")).toBeInTheDocument();
  expect(pollMs(client)).toBe(15_000);
});

it("invalidates queries when a server event arrives", async () => {
  sessionMock.mockReturnValue({ status: "authenticated" } as never);
  const { client } = renderProvider();
  await flush();
  const spy = jest.spyOn(client, "invalidateQueries");
  act(() => {
    mockSockets[0].emit("connect");
    mockSockets[0].emit("support", { userId: "u1" });
  });
  await act(async () => {
    await jest.advanceTimersByTimeAsync(400);
  });
  expect(spy).toHaveBeenCalledWith({ queryKey: queryKeys.supportThread });
});
