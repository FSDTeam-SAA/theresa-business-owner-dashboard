import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { toast } from "sonner";
import { useRequestInterview } from "../api";
import { RequestInterviewDialog } from "./request-interview-dialog";

jest.mock("sonner", () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));
jest.mock("../api", () => ({ useRequestInterview: jest.fn() }));

const mutateAsync = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  jest
    .mocked(useRequestInterview)
    .mockReturnValue({ mutateAsync, isPending: false } as never);
});

function conflict(message: string) {
  const headers = new AxiosHeaders();
  return new AxiosError("Conflict", "ERR_BAD_REQUEST", undefined, undefined, {
    status: 409,
    statusText: "Conflict",
    headers,
    config: { headers },
    data: { message },
  });
}

function renderDialog() {
  const onClose = jest.fn();
  const onRequested = jest.fn();
  render(
    <RequestInterviewDialog
      target={{ id: "bk1", name: "Sarah Chen" }}
      onClose={onClose}
      onRequested={onRequested}
    />,
  );
  return { onClose, onRequested };
}

it("sends only the filled fields and confirms with a toast", async () => {
  mutateAsync.mockResolvedValue({});
  const { onClose, onRequested } = renderDialog();
  fireEvent.change(screen.getByLabelText("Project title"), {
    target: { value: "Shopify setup" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Send Request" }));

  await waitFor(() =>
    expect(mutateAsync).toHaveBeenCalledWith({
      bookkeeperId: "bk1",
      body: { projectTitle: "Shopify setup" },
    }),
  );
  expect(toast.success).toHaveBeenCalledWith(
    "Interview request sent to Sarah Chen",
  );
  expect(onRequested).toHaveBeenCalledWith("bk1");
  expect(onClose).toHaveBeenCalled();
});

it("shows the backend message on 409 and marks the bookkeeper as requested", async () => {
  mutateAsync.mockRejectedValue(conflict("An active request already exists"));
  const { onClose, onRequested } = renderDialog();
  fireEvent.click(screen.getByRole("button", { name: "Send Request" }));

  await waitFor(() =>
    expect(toast.error).toHaveBeenCalledWith(
      "An active request already exists",
    ),
  );
  expect(onRequested).toHaveBeenCalledWith("bk1");
  expect(onClose).toHaveBeenCalled();
});

it("blocks a past deadline before calling the API", async () => {
  renderDialog();
  fireEvent.change(screen.getByLabelText("Deadline"), {
    target: { value: "2000-01-01" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Send Request" }));

  expect(
    await screen.findByText("Deadline cannot be in the past"),
  ).toBeInTheDocument();
  expect(mutateAsync).not.toHaveBeenCalled();
});
