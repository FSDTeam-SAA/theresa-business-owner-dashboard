export const DOCUMENT_CATEGORIES = [
  "resume",
  "certificate",
  "contract",
  "deliverable",
  "invoice",
  "other",
] as const;
export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

export type VaultDocument = {
  _id: string;
  title: string;
  category: DocumentCategory;
  engagementId: string | null;
  ownerId: string;
  versionCount: number;
  latest?: {
    originalName: string;
    mime: string;
    size: number;
    uploadedAt: string;
  };
  updatedAt?: string;
};

export const CATEGORY_LABELS: Record<DocumentCategory, string> = {
  resume: "Resume",
  certificate: "Certificate",
  contract: "Contract",
  deliverable: "Deliverable",
  invoice: "Invoice",
  other: "Other",
};

/** Mirrors the vault's server-side whitelist. */
export const ACCEPTED_EXTENSIONS =
  ".pdf,.png,.jpg,.jpeg,.csv,.txt,.doc,.docx,.xls,.xlsx";

export function formatFileSize(bytes?: number) {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
