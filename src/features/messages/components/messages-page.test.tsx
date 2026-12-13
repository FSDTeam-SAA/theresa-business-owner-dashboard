import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { toast } from "sonner";
import { downloadDocument } from "@/features/documents/api";
import { getData, sendData } from "@/lib/http";
import { MessagesPage } from "./messages-page";

jest.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("thread=e1"),
}));
jest.mock("next-auth/react", () => ({
  useSession: () => ({
    status: "authenticated",
    data: { user: { id: "me" } },
  }),
}));
jest.mock("sonner", () => ({
  toast: { error: jest.fn(), success: jest.fn() },
}));
jest.mock("@/features/documents/api", () => ({ downloadDocument: jest.fn() }));
jest.mock("@/lib/http", () => ({
  ...jest.requireActual("@/lib/http"),
  getData: jest.fn(),
  sendData: jest.fn(),
}));

const getDataMock = jest.mocked(getData);
const sendDataMock = jest.mocked(sendData);

const oid = (n: number) => n.toString(16).padStart(24, "0");
const at = (n: number) => new Date(2025, 0, 1, 0, n).toISOString();
const msg = (n: number, extra: object = {}) => ({
  _id: oid(n),
  engagementId: "e1",
  senderId: "bk",
  text: `message ${n}`,
  createdAt: at(n),
  ...extra,
});

/** Newest-first page of `count` messages ending just above `from`. */
const page = (from: number, count: number) =>
  Array.from({ length: count }, (_, i) => msg(from + count - i));

function routes(handlers: Record<string, (params?: unknown) => unknown>) {
  getDataMock.mockImplementation(async (url: string, config?: unknown) => {
    const handler = handlers[url];
    if (!handler) throw new Error(`unexpected GET ${url}`);
    return handler(
      (config as { params?: unknown } | undefined)?.params,
    ) as never;
  });
}

const baseRoutes = {
  "/engagement/messages/inbox": () => ({
    supportThread: { title: "Platform Support", lastMessage: null },
    engagements: [
      {
        engagementId: "e1",
        projectTitle: "Books",
        status: "active",
        otherParty: { _id: "bk", firstName: "Bea", lastName: "Keeper" },
        lastMessage: null,
      },
    ],
  }),
  "/engagement/inbox/me": () => [],
};

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MessagesPage />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  sendDataMock.mockResolvedValue({} as never);
});

describe("load earlier messages", () => {
  it("prepends older messages and hides the button on a short page", async () => {
    routes({
      ...baseRoutes,
      "/engagement/e1/messages": (params) => {
        const before = (params as { before?: string } | undefined)?.before;
        if (!before) return page(50, 50); // 51..100, oldest id 51
        expect(before).toBe(oid(51));
        return page(40, 10); // 41..50: short page, no more
      },
    });
    renderPage();
    const button = await screen.findByRole("button", {
      name: "Load earlier messages",
    });
    fireEvent.click(button);
    expect(await screen.findByText("message 41")).toBeInTheDocument();
    const items = within(screen.getByRole("log")).getAllByRole("listitem");
    expect(items).toHaveLength(60);
    expect(items[0]).toHaveTextContent("message 41");
    expect(
      screen.queryByRole("button", { name: "Load earlier messages" }),
    ).not.toBeInTheDocument();
  });
});

describe("attachments", () => {
  beforeEach(() => {
    routes({ ...baseRoutes, "/engagement/e1/messages": () => [msg(1)] });
  });

  const attach = (files: File[]) =>
    fireEvent.change(screen.getByTestId("attachment-input"), {
      target: { files },
    });

  it("uploads each file, then sends the document ids", async () => {
    sendDataMock.mockImplementation(async (_m, url, body) => {
      if (url === "/documents") {
        const name = ((body as FormData).get("file") as File).name;
        return { _id: `doc-${name}` } as never;
      }
      return {} as never;
    });
    renderPage();
    await screen.findByText("message 1");
    attach([
      new File(["a"], "a.pdf", { type: "application/pdf" }),
      new File(["b"], "b.csv", { type: "text/csv" }),
    ]);
    expect(
      screen.getByRole("button", { name: "Remove a.pdf" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() =>
      expect(sendDataMock).toHaveBeenCalledWith(
        "post",
        "/engagement/e1/messages",
        { attachments: ["doc-a.pdf", "doc-b.csv"] },
      ),
    );
    const uploads = sendDataMock.mock.calls.filter(
      ([, url]) => url === "/documents",
    );
    expect(uploads).toHaveLength(2);
    const form = uploads[0][2] as FormData;
    expect(form.get("engagementId")).toBe("e1");
    expect(form.get("file")).toBeInstanceOf(File);
  });

  it("lets chips be removed", async () => {
    renderPage();
    await screen.findByText("message 1");
    attach([new File(["a"], "a.pdf")]);
    fireEvent.click(screen.getByRole("button", { name: "Remove a.pdf" }));
    expect(screen.queryByText(/a\.pdf/)).not.toBeInTheDocument();
  });

  it("does not send the message when an upload fails", async () => {
    sendDataMock.mockRejectedValue(new Error("boom"));
    renderPage();
    await screen.findByText("message 1");
    attach([new File(["a"], "a.pdf")]);
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(jest.mocked(toast.error).mock.calls[0][0]).toContain("a.pdf");
    expect(
      sendDataMock.mock.calls.some(
        ([, url]) => url === "/engagement/e1/messages",
      ),
    ).toBe(false);
    // The file stays attached so the user can retry.
    expect(
      screen.getByRole("button", { name: "Remove a.pdf" }),
    ).toBeInTheDocument();
  });

  it("allows at most five files", async () => {
    renderPage();
    await screen.findByText("message 1");
    attach(Array.from({ length: 6 }, (_, i) => new File(["x"], `f${i}.pdf`)));
    expect(await screen.findByRole("alert")).toHaveTextContent("up to 5 files");
    expect(screen.getAllByRole("button", { name: /^Remove / })).toHaveLength(5);
    expect(screen.getByRole("button", { name: "Attach files" })).toBeDisabled();
  });

  it("renders attachment chips that download through the vault helper", async () => {
    routes({
      ...baseRoutes,
      "/engagement/e1/messages": () => [
        msg(2, {
          text: "",
          attachments: [
            {
              _id: "doc1",
              title: "Q1 report",
              originalName: "q1.pdf",
              mime: "application/pdf",
              size: 2048,
            },
          ],
        }),
      ],
    });
    renderPage();
    const chip = await screen.findByRole("button", { name: "Download q1.pdf" });
    fireEvent.click(chip);
    expect(downloadDocument).toHaveBeenCalledWith({
      _id: "doc1",
      title: "Q1 report",
      latest: { originalName: "q1.pdf" },
    });
  });
});
