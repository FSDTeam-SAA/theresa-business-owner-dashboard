import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import * as http from "@/lib/http";
import { goTo } from "./redirect";
import { returnMessage, safeSigningUrl } from "./api";
import { DocusignReturnNotice, DocusignSignButton } from "./docusign-ui";

let search = "";
jest.mock("next-auth/react", () => ({
  useSession: () => ({ status: "authenticated" }),
}));
jest.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(search),
  usePathname: () => "/dashboard/contracts/e1",
}));
jest.mock("./redirect", () => ({ goTo: jest.fn() }));
jest.mock("@/lib/http", () => ({
  ...jest.requireActual("@/lib/http"),
  getData: jest.fn(),
  sendData: jest.fn(),
}));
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

beforeEach(() => {
  jest.clearAllMocks();
  search = "";
});

describe("safeSigningUrl", () => {
  it.each([
    "https://demo.docusign.net/Signing/startinsession.aspx?t=abc",
    "https://na3.docusign.net/x",
    "https://apps-d.docusign.com/send/x",
  ])("allows %s", (url) => expect(safeSigningUrl(url)).toBeTruthy());

  it.each([
    "http://demo.docusign.net/x",
    "https://evil.example/x",
    "https://docusign.net.evil.example/x",
    "https://evildocusign.net/x",
    "https://user:pw@demo.docusign.net/x",
    "javascript:alert(1)",
    "//demo.docusign.net/x",
    "not a url",
    undefined,
    42,
  ])("refuses %s", (url) => expect(safeSigningUrl(url)).toBeNull());
});

describe("returnMessage", () => {
  it("explains each DocuSign return event", () => {
    expect(returnMessage("signing_complete")?.tone).toBe("success");
    expect(returnMessage("cancel")?.tone).toBe("info");
    expect(returnMessage("ttl_expired")?.text).toMatch(/expired/);
    expect(returnMessage("exception")?.tone).toBe("error");
    expect(returnMessage("something_else")).toBeNull();
    expect(returnMessage(null)).toBeNull();
  });
});

describe("DocusignSignButton", () => {
  const assign = goTo as jest.Mock;

  it("requests a signing URL and sends the signer to DocuSign", async () => {
    sendData.mockResolvedValue({ url: "https://demo.docusign.net/sign/abc" });
    wrap(<DocusignSignButton engagementId="e1" className="btn" />);

    fireEvent.click(
      screen.getByRole("button", { name: "Review and sign with DocuSign" }),
    );

    await waitFor(() =>
      expect(assign).toHaveBeenCalledWith("https://demo.docusign.net/sign/abc"),
    );
    expect(sendData).toHaveBeenCalledWith(
      "post",
      "/docusign/engagement/e1/sign-url",
    );
  });

  it("never redirects to an address that is not DocuSign", async () => {
    sendData.mockResolvedValue({ url: "https://evil.example/phish" });
    wrap(<DocusignSignButton engagementId="e1" className="btn" />);

    fireEvent.click(screen.getByRole("button"));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /could not be started/,
    );
    expect(assign).not.toHaveBeenCalled();
  });

  it("shows the server's reason when signing is refused", async () => {
    sendData.mockRejectedValue(
      Object.assign(new Error("x"), {
        isAxiosError: true,
        response: {
          status: 409,
          data: { message: "The bookkeeper must sign first" },
        },
      }),
    );
    wrap(<DocusignSignButton engagementId="e1" className="btn" />);

    fireEvent.click(screen.getByRole("button"));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The bookkeeper must sign first",
    );
  });
});

describe("DocusignReturnNotice", () => {
  it("syncs once on return, confirms the signature and clears the URL", async () => {
    search = "docusign=1&event=signing_complete";
    sendData.mockResolvedValue({
      status: "bookkeeper_signed",
      signed: ["bookkeeper"],
    });
    const onSynced = jest.fn();
    const replaceState = jest.spyOn(window.history, "replaceState");

    wrap(<DocusignReturnNotice engagementId="e1" onSynced={onSynced} />);

    expect(await screen.findByRole("status")).toHaveTextContent(
      /signature was recorded/,
    );
    await waitFor(() => expect(onSynced).toHaveBeenCalledTimes(1));
    expect(sendData).toHaveBeenCalledTimes(1);
    expect(sendData).toHaveBeenCalledWith(
      "post",
      "/docusign/engagement/e1/sync",
    );
    expect(replaceState).toHaveBeenCalledWith(
      null,
      "",
      "/dashboard/contracts/e1",
    );
  });

  it("does not claim success when the status could not be confirmed", async () => {
    search = "docusign=1&event=signing_complete";
    sendData.mockRejectedValue(new Error("down"));

    wrap(<DocusignReturnNotice engagementId="e1" onSynced={jest.fn()} />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /could not confirm/,
    );
  });

  it("renders nothing on an ordinary visit", () => {
    search = "";
    wrap(<DocusignReturnNotice engagementId="e1" onSynced={jest.fn()} />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(sendData).not.toHaveBeenCalled();
  });
});
