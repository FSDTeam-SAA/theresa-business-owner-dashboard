import {
  ACTIVATION_POLL_MS,
  ACTIVATION_TIMEOUT_MS,
  activationPollInterval,
  activationState,
  cleanPaymentsUrl,
  parseStripeReturn,
} from "./utils";

const ID = "65f1c2a3b4d5e6f708192a3b";

describe("activationPollInterval", () => {
  const start = 1_000_000;

  it("does not poll when nothing is being activated", () => {
    expect(activationPollInterval({}, [], start)).toBe(false);
  });

  it("polls every 3 s while the paid contract is still awaiting payment", () => {
    expect(
      activationPollInterval(
        { [ID]: start },
        [{ _id: ID, status: "awaiting_payment" }],
        start + 5_000,
      ),
    ).toBe(ACTIVATION_POLL_MS);
  });

  it("stops once the contract is active", () => {
    expect(
      activationPollInterval({ [ID]: start }, [{ _id: ID, status: "active" }], start),
    ).toBe(false);
  });

  it("stops after 60 s", () => {
    expect(
      activationPollInterval(
        { [ID]: start },
        [{ _id: ID, status: "awaiting_payment" }],
        start + ACTIVATION_TIMEOUT_MS,
      ),
    ).toBe(false);
  });

  it("keeps polling while the list has not loaded the contract yet", () => {
    expect(activationPollInterval({ [ID]: start }, undefined, start)).toBe(
      ACTIVATION_POLL_MS,
    );
  });
});

describe("activationState", () => {
  it("reports each stage of activation", () => {
    const awaiting = { _id: ID, status: "awaiting_payment" as const };
    expect(activationState(awaiting, {}, {})).toBe("idle");
    expect(activationState(awaiting, { [ID]: 1 }, {})).toBe("activating");
    expect(activationState(awaiting, { [ID]: 1 }, { [ID]: true })).toBe("timeout");
    expect(activationState({ _id: ID, status: "active" }, { [ID]: 1 }, {})).toBe(
      "active",
    );
  });
});

describe("parseStripeReturn", () => {
  it("ignores normal visits", () => {
    expect(parseStripeReturn(new URLSearchParams(`engagement=${ID}`))).toBeNull();
  });

  it.each([
    ["succeeded", "success"],
    ["processing", "success"],
    ["failed", "failed"],
    ["requires_payment_method", "failed"],
  ])("maps redirect_status=%s to %s", (status, outcome) => {
    const params = new URLSearchParams({
      engagement: ID,
      payment_intent: "pi_123",
      payment_intent_client_secret: "pi_123_secret_abc",
      redirect_status: status,
    });
    expect(parseStripeReturn(params)).toEqual({ outcome, engagementId: ID });
  });

  it("drops a malformed engagement id", () => {
    const params = new URLSearchParams({
      engagement: "../../evil",
      payment_intent_client_secret: "secret",
      redirect_status: "succeeded",
    });
    expect(parseStripeReturn(params)?.engagementId).toBeNull();
  });

  it("keeps only the engagement in the cleaned URL", () => {
    expect(cleanPaymentsUrl(ID)).toBe(`/dashboard/payments?engagement=${ID}`);
    expect(cleanPaymentsUrl(null)).toBe("/dashboard/payments");
  });
});
