// Option lists for the Business Owner Application (Figma 11753:15672).
// Values are human-readable on purpose: the backend matcher searches them
// for industry words, service names, software names (quickbooks, xero, ...),
// "virtual"/"onsite" and the support type.

export type Option = { value: string; label: string };

const plain = (labels: readonly string[]): Option[] =>
  labels.map((label) => ({ value: label, label }));

export const LANGUAGE_OPTIONS = plain(["English", "Spanish", "Other"]);
export const OTHER_LANGUAGE = "Other";

export const INDUSTRY_OPTIONS = plain([
  "Retail",
  "E-commerce",
  "Restaurant / Hospitality",
  "Construction",
  "Real Estate",
  "Healthcare",
  "Professional Services",
  "Technology",
  "Manufacturing",
  "Transportation / Logistics",
  "Beauty / Wellness",
  "Nonprofit",
  "Other",
]);

export const ENTITY_TYPE_OPTIONS = plain([
  "LLC",
  "S-Corp",
  "C-Corp",
  "Sole Proprietorship",
  "Partnership",
  "Nonprofit",
  "Other",
]);

/** The API stores a number, so each range submits its lower bound. */
export const YEARS_IN_BUSINESS_OPTIONS: Option[] = [
  { value: "0", label: "Less than 1" },
  { value: "1", label: "1–2" },
  { value: "3", label: "3–5" },
  { value: "6", label: "6–10" },
  { value: "10", label: "More than 10" },
];

export const EMPLOYEE_OPTIONS: Option[] = [
  { value: "1", label: "1–5" },
  { value: "6", label: "6–20" },
  { value: "21", label: "21–50" },
  { value: "51", label: "51–100" },
  { value: "100", label: "100+" },
];

export const SUPPORT_TYPE_OPTIONS = plain([
  "Full-time",
  "Part-time",
  "Project-based",
]);

export const ENGAGEMENT_TYPE_OPTIONS = plain([
  "Quarterly Bookkeeping",
  "Year-End Closing / Tax Prep",
  "Audit Support",
  "Financial Reporting",
  "Other",
]);

export const ONSITE_OPTIONS = plain([
  "Virtual preferred",
  "Onsite preferred",
  "No preference",
]);

export const STANDING_OPTIONS = plain([
  "Doing it myself — up to date",
  "Doing it myself — behind",
  "Have a bookkeeper — switching",
  "Never had a bookkeeper",
]);

export const CURRENT_SYSTEM_OPTIONS = plain([
  "QuickBooks Online",
  "QuickBooks Desktop",
  "Xero",
  "FreshBooks",
  "Wave",
  "Excel / Spreadsheets",
  "Bill.com",
  "Gusto",
  "Other",
  "Need setup",
]);

export const TRANSACTION_VOLUME_OPTIONS = plain([
  "Under 100",
  "100–500",
  "500–1000",
  "1000–5000",
  "5000+",
]);

/** Figma lays these out in two columns of four. */
export const SERVICE_OPTIONS = plain([
  "Monthly bookkeeping",
  "Payroll",
  "Financial reporting",
  "Fractional Controller / CFO support",
  "Catch-up / cleanup work",
  "AP / AR management",
  "Tax prep coordination",
  "Not sure — need guidance",
]);

export const INTERESTED_IN_OPTIONS = plain([
  "Tax services",
  "Business funding consultation",
]);

export const BUDGET_OPTIONS = plain([
  "Under $500",
  "$500 – $1,000",
  "$1,000 – $2,000",
  "$2,000 – $5,000",
  "$5,000+",
]);
