import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ReviewCheckins } from "@/features/reviews/components/checkins";
import { DisputesPage } from "@/features/disputes/disputes-page";
import { ShortlistPage } from "@/features/shortlist/shortlist-page";
import { SaveToShortlist } from "@/features/shortlist/save-button";
import { api } from "@/lib/api";
import * as http from "@/lib/http";
import type { Engagement } from "@/types/domain";
import { MilestonesPanel } from "./milestones-panel";

jest.mock("next-auth/react", () => ({
  useSession: () => ({ status: "authenticated" }),
}));
jest.mock("sonner", () => ({
  toast: Object.assign(jest.fn(), {
    success: jest.fn(),
    error: jest.fn(),
    info: jest.fn(),
  }),
}));
jest.mock("@/lib/api", () => ({
  api: { request: jest.fn().mockResolvedValue({ data: {} }), get: jest.fn() },
}));
jest.mock("@/lib/http", () => ({
  ...jest.requireActual("@/lib/http"),
  getData: jest.fn(),
  sendData: jest.fn(),
  getPage: jest.fn(),
}));
const getData = jest.mocked(http.getData);
const sendData = jest.mocked(http.sendData);

const wrap = (ui: React.ReactElement) =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      {ui}
    </QueryClientProvider>,
  );

beforeEach(() => jest.clearAllMocks());

const eng = (over: Partial<Engagement> = {}) =>
  ({
    _id: "e1",
    status: "active",
    milestones: [
      { _id: "m1", title: "Import data", status: "pending" },
      { _id: "m2", title: "Reconcile", status: "done" },
    ],
    ...over,
  }) as Engagement;

describe("MilestonesPanel", () => {
  it("lets the owner add a milestone and change a status while active", async () => {
    sendData.mockResolvedValue({});
    wrap(<MilestonesPanel engagement={eng()} />);
    expect(screen.getByText("1 of 2 done")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("New milestone title"), {
      target: { value: "Month-end close" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    await waitFor(() =>
      expect(sendData).toHaveBeenCalledWith(
        "post",
        "/engagement/e1/milestones",
        { title: "Month-end close", dueDate: undefined },
      ),
    );
    fireEvent.change(screen.getByLabelText("Status of Import data"), {
      target: { value: "in_progress" },
    });
    await waitFor(() =>
      expect(sendData).toHaveBeenCalledWith(
        "patch",
        "/engagement/e1/milestones/m1",
        { status: "in_progress" },
      ),
    );
  });

  it("is read-only once the project is completed", () => {
    wrap(<MilestonesPanel engagement={eng({ status: "completed" })} />);
    expect(
      screen.queryByLabelText("New milestone title"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText("Status of Import data"),
    ).not.toBeInTheDocument();
  });
});

describe("ReviewCheckins", () => {
  it("lists due 30-day check-ins, hides final reviews, and submits with dimension ratings", async () => {
    getData.mockResolvedValue([
      { engagementId: "e1", projectTitle: "Cleanup", cycle: "30_day" },
      { engagementId: "e2", cycle: "final" },
    ] as never);
    sendData.mockResolvedValue({});
    wrap(<ReviewCheckins />);
    expect(await screen.findByText("30-day check-in")).toBeInTheDocument();
    expect(screen.queryByText("Final review")).not.toBeInTheDocument();
    const submit = screen.getByRole("button", { name: "Submit review" });
    expect(submit).toBeDisabled();
    fireEvent.click(screen.getAllByRole("radio", { name: "4 stars" })[0]);
    fireEvent.click(screen.getAllByRole("radio", { name: "5 stars" })[1]);
    fireEvent.change(screen.getByLabelText("Comments"), {
      target: { value: "Great start" },
    });
    fireEvent.click(submit);
    await waitFor(() =>
      expect(sendData).toHaveBeenCalledWith("post", "/reviews", {
        engagementId: "e1",
        cycle: "30_day",
        rating: 4,
        comment: "Great start",
        ratings: { communication: 5 },
      }),
    );
  });
});

describe("DisputesPage", () => {
  it("opens a dispute for a chosen project", async () => {
    getData.mockResolvedValue([] as never);
    sendData.mockResolvedValue({});
    wrap(<DisputesPage options={[{ id: "e1", title: "Cleanup · Ada" }]} />);
    const open = screen.getByRole("button", { name: "Open dispute" });
    expect(open).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Project"), {
      target: { value: "e1" },
    });
    fireEvent.change(screen.getByLabelText("What happened?"), {
      target: { value: "Work was not delivered" },
    });
    fireEvent.click(open);
    await waitFor(() =>
      expect(sendData).toHaveBeenCalledWith("post", "/disputes", {
        engagementId: "e1",
        reason: "Work was not delivered",
      }),
    );
  });

  it("shows existing disputes and resolution outcome", async () => {
    getData.mockImplementation(
      async (url: string) =>
        (url === "/disputes/me"
          ? [
              {
                _id: "d1",
                status: "resolved",
                reason: "x",
                createdAt: "2026-12-01T00:00:00.000Z",
                engagementId: { projectTitle: "Cleanup" },
              },
            ]
          : {
              _id: "d1",
              status: "resolved",
              reason: "Work missing",
              createdAt: "2026-12-01T00:00:00.000Z",
              thread: [],
              resolution: { refunded: true, note: "Sorted" },
            }) as never,
    );
    wrap(<DisputesPage options={[]} />);
    fireEvent.click(await screen.findByRole("button", { name: "View" }));
    expect(await screen.findByRole("status")).toHaveTextContent(
      /platform fee was refunded/,
    );
  });
});

describe("shortlist", () => {
  it("toggles saved state through the API", async () => {
    getData.mockResolvedValue([{ bookkeeperId: "b1" }] as never);
    wrap(<SaveToShortlist id="b1" name="Ada" />);
    const button = await screen.findByRole("button", {
      name: /Ada \(remove from shortlist\)/,
    });
    expect(button).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(button);
    await waitFor(() =>
      expect(api.request).toHaveBeenCalledWith({
        method: "DELETE",
        url: "/shortlist/b1",
      }),
    );
  });

  it("compares two ticked bookkeepers side by side", async () => {
    getData.mockImplementation(
      async (url: string) =>
        (url === "/shortlist"
          ? [{ bookkeeperId: "b1" }, { bookkeeperId: "b2" }]
          : url.endsWith("b1")
            ? {
                _id: "b1",
                firstName: "Ada",
                lastName: "L",
                hourlyRate: 40,
                yearsOfExperience: 5,
              }
            : {
                _id: "b2",
                firstName: "Sam",
                lastName: "K",
                hourlyRate: 55,
                yearsOfExperience: 9,
              }) as never,
    );
    wrap(<ShortlistPage />);
    fireEvent.click(await screen.findByLabelText("Compare Ada L"));
    fireEvent.click(await screen.findByLabelText("Compare Sam K"));
    const table = await screen.findByRole("table", {
      name: "Side-by-side comparison",
    });
    expect(table).toHaveTextContent("$40/hr");
    expect(table).toHaveTextContent("$55/hr");
    expect(table).toHaveTextContent("9 years");
  });
});
