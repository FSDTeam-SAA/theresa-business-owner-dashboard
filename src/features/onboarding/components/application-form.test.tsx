import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { emptyApplication } from "../schema";
import { ApplicationForm } from "./application-form";

const push = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
jest.mock("@/lib/api", () => ({ api: { request: jest.fn() } }));

beforeAll(() => {
  Element.prototype.scrollIntoView = jest.fn();
});

function renderForm() {
  const client = new QueryClient();
  return render(
    <QueryClientProvider client={client}>
      <ApplicationForm
        defaults={{
          ...emptyApplication,
          fullName: "Ann Lee",
          businessEmail: "ann@example.com",
        }}
        onSubmitted={jest.fn()}
      />
    </QueryClientProvider>,
  );
}

it("prefills the owner and renders multi-select lists as checkboxes", () => {
  renderForm();
  expect(screen.getByLabelText(/Full name/)).toHaveValue("Ann Lee");
  expect(screen.getByLabelText(/Email Address/)).toHaveValue("ann@example.com");
  expect(screen.getByRole("checkbox", { name: "Payroll" })).not.toBeChecked();
  expect(screen.getByRole("radio", { name: "Spanish" })).not.toBeChecked();
});

it("shows the Other language input only when Other is chosen", () => {
  renderForm();
  expect(screen.queryByLabelText(/Which language/)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("radio", { name: "Other" }));
  expect(screen.getByLabelText(/Which language/)).toBeInTheDocument();
});

it("blocks submission and shows inline errors", async () => {
  renderForm();
  fireEvent.click(screen.getByRole("button", { name: "Submit Application" }));
  expect(
    await screen.findByText("Choose at least one service."),
  ).toBeInTheDocument();
  expect(screen.getByText("Select your industry.")).toBeInTheDocument();
  expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  expect(push).not.toHaveBeenCalled();
});
