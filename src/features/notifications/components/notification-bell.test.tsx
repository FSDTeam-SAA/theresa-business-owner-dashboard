import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NotificationBell } from "./notification-bell";
import * as api from "../api/notifications.api";

const push = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
jest.mock("../api/notifications.api");

function renderBell() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <NotificationBell />
    </QueryClientProvider>,
  );
}

const open = async () => {
  const trigger = await screen.findByRole("button", {
    name: "Notifications, 2 unread",
  });
  // Radix opens on pointerdown; keyboard Enter is the accessible equivalent.
  fireEvent.keyDown(trigger, { key: "Enter" });
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(api.getUnreadCount).mockResolvedValue(2);
  jest.mocked(api.listNotifications).mockResolvedValue({
    data: [
      {
        _id: "n1",
        type: "request.created",
        title: "New interview request",
        body: "Month-end close",
        link: "/dashboard/requests",
        createdAt: new Date().toISOString(),
      },
      {
        _id: "n2",
        type: "engagement.created",
        title: "Untrusted link",
        link: "https://evil.example/phish",
        readAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      },
    ],
    meta: { page: 1, limit: 20, total: 2, unread: 2 },
  });
  jest.mocked(api.markNotificationRead).mockResolvedValue({ markedRead: 1 });
  jest.mocked(api.markAllNotificationsRead).mockResolvedValue({ markedRead: 2 });
});

it("announces the unread count and lists notifications when opened", async () => {
  renderBell();
  await open();
  expect(await screen.findByText("New interview request")).toBeInTheDocument();
  expect(screen.getByText("(unread)")).toBeInTheDocument();
  expect(api.listNotifications).toHaveBeenCalled();
});

it("marks an unread item read and follows only in-app links", async () => {
  renderBell();
  await open();
  fireEvent.click(await screen.findByText("New interview request"));
  await waitFor(() =>
    expect(api.markNotificationRead).toHaveBeenCalledWith("n1"),
  );
  expect(push).toHaveBeenCalledWith("/dashboard/requests");

  await open();
  fireEvent.click(await screen.findByText("Untrusted link"));
  expect(push).toHaveBeenCalledTimes(1); // absolute URL ignored
  expect(api.markNotificationRead).toHaveBeenCalledTimes(1); // already read
});

it("marks everything read", async () => {
  renderBell();
  await open();
  fireEvent.click(await screen.findByRole("button", { name: "Mark all as read" }));
  await waitFor(() => expect(api.markAllNotificationsRead).toHaveBeenCalled());
});
