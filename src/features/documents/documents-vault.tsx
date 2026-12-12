"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { getErrorMessage } from "@/lib/http";
import {
  downloadDocument,
  useDeleteDocument,
  useDocuments,
  useUploadDocument,
  useUploadVersion,
} from "./api";
import {
  ACCEPTED_EXTENSIONS,
  CATEGORY_LABELS,
  DOCUMENT_CATEGORIES,
  formatFileSize,
  type DocumentCategory,
  type VaultDocument,
} from "./types";

function DocumentRow({ doc }: { doc: VaultDocument }) {
  const versionInput = useRef<HTMLInputElement>(null);
  const remove = useDeleteDocument();
  const addVersion = useUploadVersion();
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(getErrorMessage(e, "Something went wrong. Please try again."));
    }
  };

  return (
    <li className="flex flex-col gap-2 rounded-[8px] bg-white p-4 drop-shadow-[4px_4px_4px_rgba(0,0,0,0.1)] sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="truncate text-[18px] text-ink">{doc.title}</p>
        <p className="text-[14px] text-[#6a6a6a]">
          {CATEGORY_LABELS[doc.category]}
          {doc.latest &&
            ` · ${formatFileSize(doc.latest.size)} · ${formatDate(doc.latest.uploadedAt)}`}
          {doc.versionCount > 1 && ` · v${doc.versionCount}`}
        </p>
        {error && (
          <p role="alert" className="text-[14px] text-red-600">
            {error}
          </p>
        )}
      </div>
      <div className="flex shrink-0 gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => run(() => downloadDocument(doc))}
        >
          Download
        </Button>
        <input
          ref={versionInput}
          type="file"
          hidden
          accept={ACCEPTED_EXTENSIONS}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file)
              void run(() => addVersion.mutateAsync({ id: doc._id, file }));
          }}
        />
        <Button
          variant="outline"
          size="sm"
          disabled={addVersion.isPending}
          onClick={() => versionInput.current?.click()}
        >
          {addVersion.isPending ? "Uploading…" : "New version"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={remove.isPending}
          onClick={() => {
            if (window.confirm(`Delete "${doc.title}" and all its versions?`))
              void run(() => remove.mutateAsync(doc._id));
          }}
        >
          Delete
        </Button>
      </div>
    </li>
  );
}

export function DocumentsVault() {
  const [category, setCategory] = useState<DocumentCategory | "">("");
  const [uploadCategory, setUploadCategory] =
    useState<DocumentCategory>("other");
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const query = useDocuments({ category: category || undefined, limit: 50 });
  const upload = useUploadDocument();

  const onPick = async (file?: File) => {
    if (!file) return;
    setUploadError(null);
    try {
      await upload.mutateAsync({ file, category: uploadCategory });
    } catch (e) {
      setUploadError(getErrorMessage(e, "Upload failed. Please try again."));
    }
  };

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-[14px] text-[#6a6a6a]">
          Show
          <select
            aria-label="Filter by category"
            className="ml-2 rounded border px-2 py-1"
            value={category}
            onChange={(e) =>
              setCategory(e.target.value as DocumentCategory | "")
            }
          >
            <option value="">All</option>
            {DOCUMENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </label>
        <div className="ml-auto flex items-center gap-2">
          <select
            aria-label="Category for new upload"
            className="rounded border px-2 py-1"
            value={uploadCategory}
            onChange={(e) =>
              setUploadCategory(e.target.value as DocumentCategory)
            }
          >
            {DOCUMENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
          <input
            ref={fileInput}
            type="file"
            hidden
            accept={ACCEPTED_EXTENSIONS}
            aria-label="Upload document"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              void onPick(file);
            }}
          />
          <Button
            disabled={upload.isPending}
            onClick={() => fileInput.current?.click()}
          >
            {upload.isPending ? "Uploading…" : "Upload document"}
          </Button>
        </div>
      </div>
      {uploadError && (
        <p role="alert" className="text-[14px] text-red-600">
          {uploadError}
        </p>
      )}
      <p className="text-[13px] text-[#6a6a6a]">
        PDF, PNG, JPG, CSV, TXT, Word or Excel files. Documents are private to
        you and, for project files, the people on that engagement.
      </p>

      {query.isLoading ? (
        <p>Loading documents…</p>
      ) : query.isError ? (
        <p role="alert" className="text-red-600">
          {getErrorMessage(query.error, "Could not load your documents.")}
        </p>
      ) : query.data && query.data.data.length === 0 ? (
        <p className="text-[#6a6a6a]">
          No documents yet. Upload your first one to get started.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {query.data?.data.map((doc) => (
            <DocumentRow key={doc._id} doc={doc} />
          ))}
        </ul>
      )}
    </section>
  );
}
