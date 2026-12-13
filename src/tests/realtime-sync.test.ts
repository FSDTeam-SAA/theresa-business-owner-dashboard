import { QueryClient } from "@tanstack/react-query";
import { createRealtimeSync, pollInterval } from "@/lib/realtime-sync";
import { queryKeys } from "@/lib/query-keys";

function setup() {
  const client = new QueryClient();
  const invalidate = jest.spyOn(client, "invalidateQueries");
  const sync = createRealtimeSync(client, 300);
  const keys = () => invalidate.mock.calls.map(([filter]) => filter?.queryKey);
  return { client, sync, invalidate, keys };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it("message invalidates that thread, the inbox and the overview", () => {
  const { sync, keys } = setup();
  sync.handle({ name: "message", payload: { engagementId: "e1" } });
  jest.advanceTimersByTime(300);
  expect(keys()).toEqual(
    expect.arrayContaining([
      queryKeys.thread("e1"),
      queryKeys.inbox,
      queryKeys.overview,
    ]),
  );
});

it("support invalidates the support thread and the inbox", () => {
  const { sync, keys } = setup();
  sync.handle({ name: "support", payload: { userId: "u1" } });
  jest.advanceTimersByTime(300);
  expect(keys()).toEqual(
    expect.arrayContaining([queryKeys.supportThread, queryKeys.inbox]),
  );
  expect(keys()).not.toContainEqual(queryKeys.thread("u1"));
});

it("engagement invalidates engagements, that engagement and the overview", () => {
  const { sync, keys } = setup();
  sync.handle({
    name: "engagement",
    payload: { engagementId: "e9", kind: "engagement.signed" },
  });
  jest.advanceTimersByTime(300);
  expect(keys()).toEqual(
    expect.arrayContaining([
      queryKeys.engagements,
      queryKeys.engagement("e9"),
      queryKeys.overview,
    ]),
  );
});

it("debounces bursts into one invalidation per key", () => {
  const { sync, invalidate } = setup();
  for (let i = 0; i < 5; i += 1) {
    sync.handle({ name: "message", payload: { engagementId: "e1" } });
  }
  expect(invalidate).not.toHaveBeenCalled();
  jest.advanceTimersByTime(300);
  expect(invalidate).toHaveBeenCalledTimes(3);
});

it("notification updates cached list and unread count, once per id", () => {
  const { client, sync, keys } = setup();
  client.setQueryData(queryKeys.notificationsUnread, 2);
  client.setQueryData(queryKeys.notifications, {
    data: [],
    meta: { page: 1, limit: 20, total: 0, unread: 2 },
  });
  const payload = {
    _id: "n1",
    type: "message.received",
    title: "Hi",
    createdAt: new Date().toISOString(),
  };
  sync.handle({ name: "notification", payload });
  sync.handle({ name: "notification", payload });
  expect(client.getQueryData(queryKeys.notificationsUnread)).toBe(3);
  expect(
    client.getQueryData<{ data: { _id: string }[] }>(queryKeys.notifications)
      ?.data,
  ).toHaveLength(1);
  jest.advanceTimersByTime(300);
  expect(keys()).toContainEqual(queryKeys.notificationsAll);
});

it("pollInterval is a slow fallback only while connected", () => {
  expect(pollInterval(true, 5_000)).toBe(60_000);
  expect(pollInterval(false, 5_000)).toBe(5_000);
});
