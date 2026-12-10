import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { sendData } from "@/lib/http";
import type { Engagement } from "@/types/domain";
import { SignContractDialog } from "./sign-contract-dialog";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
}));
jest.mock("@/features/account/api", () => ({
  useCurrentUser: () => ({
    data: { _id: "u1", role: "business", firstName: "Lena", lastName: "Park" },
  }),
}));
jest.mock("@/lib/http", () => ({
  ...jest.requireActual("@/lib/http"),
  sendData: jest.fn(),
}));
jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

const engagement: Engagement = {
  _id: "65f1c2a3b4d5e6f708192a3b",
  status: "bookkeeper_signed",
  paymentStatus: "unpaid",
  businessId: "u1",
  bookkeeperId: { _id: "b1", firstName: "Sarah", lastName: "Chen" },
  projectTitle: "E-commerce Bookkeeping Setup",
  projectDetails: "Setup",
  contractText: "1. Scope\n2. Payment terms",
  projectValueCents: 240000,
  platformFeeCents: 24000,
  currency: "usd",
  createdAt: "2026-08-10T00:00:00.000Z",
};

function renderDialog(onOpenChange = jest.fn()) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <SignContractDialog engagement={engagement} open onOpenChange={onOpenChange} />
    </QueryClientProvider>,
  );
  return onOpenChange;
}

beforeAll(() => {
  // Radix Checkbox measures itself; jsdom has no ResizeObserver.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

beforeEach(() => jest.clearAllMocks());

it("shows the value, the 10% fee and the contract text, prefilled with the owner's name", () => {
  renderDialog();
  expect(screen.getByText("$2,400")).toBeInTheDocument();
  expect(screen.getByText("$240")).toBeInTheDocument();
  expect(screen.getByText(/2\. Payment terms/)).toBeInTheDocument();
  expect(screen.getByLabelText("Type your full legal name")).toHaveValue("Lena Park");
});

it("requires accepting the terms before signing", async () => {
  renderDialog();
  fireEvent.click(screen.getByRole("button", { name: "Sign Contract" }));
  expect(
    await screen.findByText("Accept the contract terms to continue."),
  ).toBeInTheDocument();
  expect(sendData).not.toHaveBeenCalled();
});

it("posts the typed signature and closes on success", async () => {
  jest.mocked(sendData).mockResolvedValue({ ...engagement, status: "awaiting_payment" });
  const onOpenChange = renderDialog();
  fireEvent.change(screen.getByLabelText("Type your full legal name"), {
    target: { value: "  Lena M. Park " },
  });
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: "Sign Contract" }));
  await waitFor(() =>
    expect(sendData).toHaveBeenCalledWith(
      "post",
      `/engagement/${engagement._id}/sign`,
      { signature: "Lena M. Park", accepted: true },
    ),
  );
  await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
});
