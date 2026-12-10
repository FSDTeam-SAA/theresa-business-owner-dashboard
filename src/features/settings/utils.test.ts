import type { BusinessProfile } from "@/types/domain";
import { passwordSchema, profileSchema } from "./schema";
import {
  buildProfilePatch,
  companySizeLabel,
  displayWebsite,
  isEmptyPatch,
  isValidWebsite,
  normalizeWebsite,
  parseTab,
  profileToFormValues,
  validateLogoFile,
} from "./utils";

const profile = {
  _id: "p1",
  userId: "u1",
  businessName: "BrightPath Solutions",
  industry: "Consulting",
  anythingElse: "We help.",
  numberOfEmployees: 50,
  businessEmail: "hi@brightpath.com",
  businessLocation: "Sydney, Australia",
  businessPhoneNumber: "+61 412 345 678",
  website: "https://brightpath.com",
  status: "approved",
} as BusinessProfile;

describe("website helpers", () => {
  it("adds https:// and keeps explicit schemes", () => {
    expect(normalizeWebsite(" www.acme.com ")).toBe("https://www.acme.com");
    expect(normalizeWebsite("http://acme.com")).toBe("http://acme.com");
    expect(normalizeWebsite("")).toBe("");
  });

  it("validates hosts and rejects other schemes", () => {
    expect(isValidWebsite("")).toBe(true);
    expect(isValidWebsite("acme.com/about")).toBe(true);
    expect(isValidWebsite("localhost")).toBe(false);
    expect(isValidWebsite("javascript:alert(1)")).toBe(false);
    expect(isValidWebsite("https://user:pw@acme.com")).toBe(false);
  });

  it("shows the bare host", () => {
    expect(displayWebsite("https://www.acme.com/")).toBe("www.acme.com");
  });
});

describe("buildProfilePatch", () => {
  it("is empty when nothing changed", () => {
    expect(isEmptyPatch(buildProfilePatch(profile, profileToFormValues(profile)))).toBe(true);
  });

  it("sends only changed fields, trimmed, with numbers as numbers", () => {
    const values = {
      ...profileToFormValues(profile),
      businessName: "  BrightPath Co ",
      numberOfEmployees: "120",
      website: "brightpath.io",
      industry: "Consulting ",
    };
    expect(buildProfilePatch(profile, values)).toEqual({
      businessName: "BrightPath Co",
      numberOfEmployees: 120,
      website: "https://brightpath.io",
    });
  });

  it("treats an equivalent website as unchanged and a cleared one as null", () => {
    const same = { ...profileToFormValues(profile), website: "brightpath.com" };
    expect(buildProfilePatch({ ...profile, website: "brightpath.com" }, same)).toEqual({});
    const cleared = { ...profileToFormValues(profile), website: " " };
    expect(buildProfilePatch(profile, cleared)).toEqual({ website: null });
  });

  it("allows clearing the optional description", () => {
    const values = { ...profileToFormValues(profile), anythingElse: "" };
    expect(buildProfilePatch(profile, values)).toEqual({ anythingElse: "" });
  });
});

describe("profileSchema", () => {
  it("accepts the saved profile and rejects bad input", () => {
    expect(profileSchema.safeParse(profileToFormValues(profile)).success).toBe(true);
    const bad = profileSchema.safeParse({
      ...profileToFormValues(profile),
      businessEmail: "nope",
      numberOfEmployees: "1.5",
      website: "not a site",
    });
    expect(bad.success).toBe(false);
    const fields = bad.error?.issues.map((issue) => issue.path[0]);
    expect(fields).toEqual(
      expect.arrayContaining(["businessEmail", "numberOfEmployees", "website"]),
    );
  });
});

describe("passwordSchema", () => {
  it("requires a 6+ character new password that matches and differs", () => {
    const ok = { oldPassword: "old-pass", newPassword: "new-pass", confirmPassword: "new-pass" };
    expect(passwordSchema.safeParse(ok).success).toBe(true);
    const mismatch = passwordSchema.safeParse({ ...ok, confirmPassword: "other" });
    expect(mismatch.error?.issues[0].path).toEqual(["confirmPassword"]);
    expect(passwordSchema.safeParse({ ...ok, newPassword: "12345", confirmPassword: "12345" }).success).toBe(false);
    expect(
      passwordSchema.safeParse({ oldPassword: "same-pw", newPassword: "same-pw", confirmPassword: "same-pw" }).success,
    ).toBe(false);
  });
});

describe("misc", () => {
  it("validates logo type and size", () => {
    expect(validateLogoFile({ type: "image/png", size: 1024 })).toBeNull();
    expect(validateLogoFile({ type: "image/gif", size: 1024 })).toMatch(/JPG, PNG or WebP/);
    expect(validateLogoFile({ type: "image/webp", size: 6 * 1024 * 1024 })).toMatch(/5 MB/);
  });

  it("parses the tab query and labels company size", () => {
    expect(parseTab("password")).toBe("password");
    expect(parseTab("anything")).toBe("profile");
    expect(parseTab(null)).toBe("profile");
    expect(companySizeLabel(50)).toBe("50+ Employees");
    expect(companySizeLabel(undefined)).toBe("—");
  });
});
