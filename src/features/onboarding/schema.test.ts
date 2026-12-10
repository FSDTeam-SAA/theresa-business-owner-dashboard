import {
  applicationSchema,
  emptyApplication,
  isValidWebsite,
  normalizeWebsite,
  toApplicationPayload,
  type ApplicationValues,
} from "./schema";

const complete: ApplicationValues = {
  ...emptyApplication,
  fullName: "  Savannah Nguyen ",
  businessName: "Luminary Co.",
  businessEmail: "owner@luminary.co",
  businessPhoneNumber: "(406) 555-0120",
  preferredLanguage: "English",
  industry: "Retail",
  entityType: "LLC",
  yearsInBusiness: "3",
  numberOfEmployees: "21",
  businessLocation: "New York, NY",
  supportType: "Part-time",
  annualSales: "$45000",
  engagementTypes: ["Quarterly Bookkeeping"],
  onsiteOrVirtual: "Virtual preferred",
  whereDoYouStandToday: ["Doing it myself — behind"],
  currentSystem: "QuickBooks Online",
  monthlyTransactionVolume: "100–500",
  servicesYouAreLookingFor: ["Monthly bookkeeping", "Payroll"],
  businessCoaching: "Quarterly planning",
  monthlyBudgetRange: "$500 – $1,000",
};

describe("normalizeWebsite", () => {
  it("adds https:// when the protocol is missing", () => {
    expect(normalizeWebsite("luminary.co")).toBe("https://luminary.co");
    expect(normalizeWebsite(" http://luminary.co ")).toBe("http://luminary.co");
  });

  it("treats blank and bare-protocol input as no website", () => {
    expect(normalizeWebsite("")).toBeUndefined();
    expect(normalizeWebsite("   ")).toBeUndefined();
    expect(normalizeWebsite("https://")).toBeUndefined();
  });

  it("rejects hosts the API's @IsUrl would refuse", () => {
    expect(isValidWebsite("https://luminary.co/about")).toBe(true);
    expect(isValidWebsite("https://localhost")).toBe(false);
    expect(isValidWebsite("https://my site.com")).toBe(false);
    expect(isValidWebsite("ftp://luminary.co")).toBe(false);
  });
});

describe("applicationSchema", () => {
  it("accepts a complete application", () => {
    expect(applicationSchema.safeParse(complete).success).toBe(true);
  });

  it("requires the API's required fields and non-empty lists", () => {
    const result = applicationSchema.safeParse(emptyApplication);
    expect(result.success).toBe(false);
    const paths = result.error!.issues.map((issue) => issue.path[0]);
    expect(paths).toEqual(
      expect.arrayContaining([
        "fullName",
        "businessEmail",
        "businessPhoneNumber",
        "yearsInBusiness",
        "engagementTypes",
        "whereDoYouStandToday",
        "servicesYouAreLookingFor",
        "businessCoaching",
        "monthlyBudgetRange",
      ]),
    );
    expect(paths).not.toContain("website");
    expect(paths).not.toContain("interestedIn");
    expect(paths).not.toContain("anythingElse");
  });

  it("asks for the language name when Other is chosen", () => {
    const result = applicationSchema.safeParse({
      ...complete,
      preferredLanguage: "Other",
    });
    expect(result.success).toBe(false);
    expect(result.error!.issues[0].path).toEqual(["preferredLanguageOther"]);
  });

  it("rejects an invalid website and email", () => {
    const result = applicationSchema.safeParse({
      ...complete,
      website: "not a site",
      businessEmail: "nope",
    });
    const paths = result.error!.issues.map((issue) => issue.path[0]);
    expect(paths).toEqual(expect.arrayContaining(["website", "businessEmail"]));
  });
});

describe("toApplicationPayload", () => {
  it("submits numbers for the range selects and trims text", () => {
    const payload = toApplicationPayload(complete);
    expect(payload.yearsInBusiness).toBe(3);
    expect(payload.numberOfEmployees).toBe(21);
    expect(payload.fullName).toBe("Savannah Nguyen");
    expect(payload.preferredLanguage).toBe("English");
  });

  it("maps 'Less than 1' year to 0", () => {
    expect(
      toApplicationPayload({ ...complete, yearsInBusiness: "0" })
        .yearsInBusiness,
    ).toBe(0);
  });

  it("omits optional keys when empty so the whitelist never sees blanks", () => {
    const payload = toApplicationPayload(complete);
    expect(payload).not.toHaveProperty("website");
    expect(payload).not.toHaveProperty("interestedIn");
    expect(payload).not.toHaveProperty("anythingElse");
    expect(payload).not.toHaveProperty("preferredLanguageOther");
  });

  it("normalises the website and keeps optional lists", () => {
    const payload = toApplicationPayload({
      ...complete,
      website: "luminary.co",
      interestedIn: ["Tax services"],
      anythingElse: "  Behind since March. ",
    });
    expect(payload.website).toBe("https://luminary.co");
    expect(payload.interestedIn).toEqual(["Tax services"]);
    expect(payload.anythingElse).toBe("Behind since March.");
  });

  it("submits the typed language when Other is chosen", () => {
    const payload = toApplicationPayload({
      ...complete,
      preferredLanguage: "Other",
      preferredLanguageOther: "  French ",
    });
    expect(payload.preferredLanguage).toBe("French");
  });
});
