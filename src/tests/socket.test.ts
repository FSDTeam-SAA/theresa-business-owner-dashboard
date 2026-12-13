import { EventEmitter } from "events";
import { io } from "socket.io-client";
import { createRealtime, type RealtimeEvent } from "@/lib/socket";

type FakeSocket = EventEmitter & { disconnect: jest.Mock };
const mockSockets: FakeSocket[] = [];

jest.mock("socket.io-client", () => ({
  io: jest.fn(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const socket = new (require("events").EventEmitter)();
    socket.disconnect = jest.fn();
    mockSockets.push(socket);
    return socket;
  }),
}));

const ioMock = jest.mocked(io);

async function flush() {
  await jest.advanceTimersByTimeAsync(0);
}

function setup(tokens: (string | null)[] = ["t1", "t2", "t3", "t4"]) {
  const queue = [...tokens];
  const getToken = jest.fn(async () => queue.shift() ?? null);
  const onEvent = jest.fn<void, [RealtimeEvent]>();
  const onStatus = jest.fn<void, [boolean]>();
  const client = createRealtime({
    origin: "https://api.example.com",
    getToken,
    onEvent,
    onStatus,
    baseDelayMs: 100,
    maxDelayMs: 400,
    maxFailures: 3,
  });
  return { client, getToken, onEvent, onStatus };
}

beforeEach(() => {
  jest.useFakeTimers();
  mockSockets.length = 0;
  ioMock.mockClear();
});
afterEach(() => jest.useRealTimers());

it("connects to the origin with only the access token in auth", async () => {
  const { client, onStatus } = setup();
  client.start();
  await flush();
  expect(ioMock).toHaveBeenCalledTimes(1);
  expect(ioMock).toHaveBeenCalledWith("https://api.example.com", {
    auth: { token: "t1" },
    transports: ["websocket"],
    reconnection: false,
  });
  mockSockets[0].emit("connect");
  expect(onStatus).toHaveBeenLastCalledWith(true);
  client.stop();
  expect(mockSockets[0].disconnect).toHaveBeenCalled();
  expect(onStatus).toHaveBeenLastCalledWith(false);
});

it("does not connect without a token", async () => {
  const { client } = setup([null]);
  client.start();
  await flush();
  expect(ioMock).not.toHaveBeenCalled();
  client.stop();
});

it("reconnects with a fresh token after unauthorized", async () => {
  const { client, getToken } = setup();
  client.start();
  await flush();
  mockSockets[0].emit("unauthorized");
  await jest.advanceTimersByTimeAsync(100);
  expect(getToken).toHaveBeenCalledTimes(2);
  expect(ioMock).toHaveBeenCalledTimes(2);
  expect(ioMock.mock.calls[1][1]).toMatchObject({ auth: { token: "t2" } });
  client.stop();
});

it("reconnects with a fresh token after the server disconnects", async () => {
  const { client, onStatus } = setup();
  client.start();
  await flush();
  mockSockets[0].emit("connect");
  mockSockets[0].emit("disconnect", "io server disconnect");
  expect(onStatus).toHaveBeenLastCalledWith(false);
  await jest.advanceTimersByTimeAsync(100);
  expect(ioMock.mock.calls[1][1]).toMatchObject({ auth: { token: "t2" } });
  client.stop();
});

it("backs off and stops after repeated failures", async () => {
  const { client } = setup(["a", "b", "c", "d", "e"]);
  client.start();
  await flush();
  mockSockets[0].emit("connect_error", new Error("x")); // failure 1 -> 100ms
  await jest.advanceTimersByTimeAsync(99);
  expect(ioMock).toHaveBeenCalledTimes(1);
  await jest.advanceTimersByTimeAsync(1);
  expect(ioMock).toHaveBeenCalledTimes(2);
  mockSockets[1].emit("connect_error", new Error("x")); // failure 2 -> 200ms
  await jest.advanceTimersByTimeAsync(200);
  expect(ioMock).toHaveBeenCalledTimes(3);
  mockSockets[2].emit("connect_error", new Error("x")); // failure 3 -> give up
  await jest.advanceTimersByTimeAsync(10_000);
  expect(ioMock).toHaveBeenCalledTimes(3);
  client.stop();
});

it("forwards server events and ignores them after stop", async () => {
  const { client, onEvent } = setup();
  client.start();
  await flush();
  const socket = mockSockets[0];
  socket.emit("message", { engagementId: "e1" });
  socket.emit("engagement", { engagementId: "e1", kind: "engagement.signed" });
  expect(onEvent).toHaveBeenCalledWith({
    name: "message",
    payload: { engagementId: "e1" },
  });
  expect(onEvent).toHaveBeenCalledTimes(2);
  client.stop();
  socket.emit("message", { engagementId: "e2" });
  expect(onEvent).toHaveBeenCalledTimes(2);
});
