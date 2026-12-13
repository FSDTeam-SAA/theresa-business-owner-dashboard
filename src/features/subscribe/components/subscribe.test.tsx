import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { getData, getPage, sendData } from "@/lib/http";
import { SubscribeView } from "./subscribe-view";

const confirmPayment = jest.fn();
let configured = true;

jest.mock("@stripe/stripe-js", () => ({ loadStripe: jest.fn() }));
jest.mock("@stripe/react-stripe-js", () => ({
  Elements: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  PaymentElement: ({ onReady }: { onReady?: () => void }) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { useEffect } = require("react");
    useEffect(() => onReady?.(), [onReady]);
    return <div data-testid="payment-element" />;
  },
  useStripe: () => ({ confirmPayment }),
  useElements: () => ({}),
}));
jest.mock("@/features/payments/stripe", () => ({
  getStripe: () => null,
  get stripeConfigured() {
    return configured;
  },
}));
jest.mock("next-auth/react", () => ({
  useSession: () => ({ status: "authenticated" }),
}));
jest.mock("@/components/layout/dashboard-header", () => ({
  DashboardHeader: ({ title }: { title: string }) => <h1>{title}</h1>,
}));
jest.mock("sonner", () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));
jest.mock("@/lib/http", () => ({
  ...jest.requireActual("@/lib/http"),
  getData: jest.fn(),
  getPage: jest.fn(),
  sendData: jest.fn(),
}));

const getDataMock = jest.mocked(getData);
const getPageMock = jest.mocked(getPage);
const sendDataMock = jest.mocked(sendData);

const monthly = {
  _id: "p1",
  planName: "Pro Monthly",
  price: 49,
  features: ["Priority matching"],
  durationDays: 30,
};
const lifetime = {
  _id: "p2",
  planName: "Starter Pack",
  price: 99,
  features: [],
  durationDays: 0,
};
const lapsed = {
  _id: "p3",
  planName: "Old Plan",
  price: 10,
  features: [],
  durationDays: 30,
};
const activeMonthly = {
  _id: "a1",
  amount: 49,
  status: "completed",
  expiresAt: "2099-01-05T00:00:00.000Z",
  createdAt: "2026-12-01T00:00:00.000Z",
  subscribe: {
    _id: "p1",
    planName: "Pro Monthly",
    price: 49,
    features: [],
    durationDays: 30,
  },
};
const activeLifetime = {
  ...activeMonthly,
  _id: "a2",
  expiresAt: undefined,
  subscribe: {
    _id: "p2",
    planName: "Starter Pack",
    price: 99,
    features: [],
    durationDays: 0,
  },
};

let activeResponses: unknown[][] = [];
let history: unknown[] = [];

beforeEach(() => {
  jest.clearAllMocks();
  configured = true;
  activeResponses = [[activeMonthly, activeLifetime]];
  history = [];
  getPageMock.mockResolvedValue({
    data: [monthly, lifetime, lapsed],
    meta: { page: 1, limit: 100, total: 3 },
  });
  getDataMock.mockImplementation(async (url: string) => {
    if (url === "/payment/me/history") return history as never;
    const next =
      activeResponses.length > 1 ? activeResponses.shift() : activeResponses[0];
    return next as never;
  });
});

function renderView() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <SubscribeView />
    </QueryClientProvider>,
  );
}

it("labels active, one-time and lapsed plans", async () => {
  renderView();
  expect(
    await screen.findByText("Active until Jan 05, 2099"),
  ).toBeInTheDocument();
  expect(screen.getByText("Active")).toBeInTheDocument();
  expect(screen.getAllByText("30 days")).toHaveLength(2);
  expect(screen.getAllByText("One-time").length).toBeGreaterThan(0);
  expect(
    screen.queryByRole("button", { name: "Choose plan Pro Monthly" }),
  ).toBeNull();
  expect(
    screen.queryByRole("button", { name: "Choose plan Starter Pack" }),
  ).toBeNull();
  // Lapsed plan is not in the active list, so it can be bought again.
  expect(
    screen.getByRole("button", { name: "Choose plan Old Plan" }),
  ).toBeInTheDocument();
});

it("shows the server message when the plan is already owned", async () => {
  activeResponses = [[]];
  sendDataMock.mockRejectedValue({
    isAxiosError: true,
    response: { data: { message: "You already have this subscription" } },
  });
  renderView();
  fireEvent.click(
    await screen.findByRole("button", { name: "Choose plan Pro Monthly" }),
  );
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "You already have this subscription",
  );
});

it("says payments are unavailable without a publishable key", async () => {
  configured = false;
  activeResponses = [[]];
  renderView();
  fireEvent.click(
    await screen.findByRole("button", { name: "Choose plan Pro Monthly" }),
  );
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Payments are not available right now",
  );
  expect(sendDataMock).not.toHaveBeenCalled();
});

describe("checkout", () => {
  async function startPayment() {
    sendDataMock.mockResolvedValue({
      clientSecret: "cs_1",
      paymentIntentId: "pi_1",
      amount: 49,
    } as never);
    confirmPayment.mockResolvedValue({
      paymentIntent: { status: "succeeded" },
    });
    renderView();
    fireEvent.click(
      await screen.findByRole("button", { name: "Choose plan Pro Monthly" }),
    );
    const pay = await screen.findByRole("button", { name: "Pay $49" });
    await waitFor(() => expect(pay).toBeEnabled());
    expect(sendDataMock).toHaveBeenCalledWith("post", "/payment/p1");
    jest.useFakeTimers();
    await act(async () => {
      fireEvent.click(pay);
    });
    expect(confirmPayment).toHaveBeenCalled();
  }

  afterEach(() => jest.useRealTimers());

  it("polls until the plan appears, then shows success", async () => {
    activeResponses = [[], [], [activeMonthly]];
    await startPayment();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Confirming your plan",
    );
    for (let i = 0; i < 3; i += 1)
      await act(async () => {
        await jest.advanceTimersByTimeAsync(2_000);
      });
    expect(
      screen.getByText("Your Pro Monthly plan is now active."),
    ).toBeInTheDocument();
  });

  it("gives up after about 30 seconds with a confirming message", async () => {
    activeResponses = [[]];
    await startPayment();
    await act(async () => {
      await jest.advanceTimersByTimeAsync(31_000);
    });
    expect(
      screen.getByText(
        "Your payment is being confirmed; this page will update shortly.",
      ),
    ).toBeInTheDocument();
  });
});

it("renders billing history with plan, amount and expiry", async () => {
  activeResponses = [[]];
  history = [
    {
      _id: "h1",
      amount: 49,
      paymentType: "subscription",
      status: "completed",
      createdAt: "2026-12-01T00:00:00.000Z",
      expiresAt: "2099-01-05T00:00:00.000Z",
      subscribe: { _id: "p1", price: 49 },
    },
    {
      _id: "h2",
      amount: 20,
      paymentType: "course",
      status: "pending",
      createdAt: "2026-11-01T00:00:00.000Z",
    },
  ];
  renderView();
  expect(
    await screen.findByText("Paid · expires Jan 05, 2099"),
  ).toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "Pro Monthly" })).toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "Course" })).toBeInTheDocument();
  expect(screen.getByText("Pending")).toBeInTheDocument();
});
