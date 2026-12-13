"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { getPage, sendData, toFormData, type ListParams } from "@/lib/http";
import type { DocumentCategory, VaultDocument } from "./types";

const UPLOAD_TIMEOUT_MS = 60_000;

export type DocumentParams = ListParams & {
  category?: string;
  engagementId?: string;
};
export const documentKeys = {
  all: ["documents"] as const,
  list: (params: DocumentParams) => ["documents", "list", params] as const,
};

export function useDocuments(params: DocumentParams = {}) {
  return useQuery({
    queryKey: documentKeys.list(params),
    queryFn: () => getPage<VaultDocument>("/documents", params as ListParams),
  });
}

export function useUploadDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      file: File;
      title?: string;
      category: DocumentCategory;
      engagementId?: string;
    }) =>
      sendData<VaultDocument>(
        "post",
        "/documents",
        toFormData(
          {
            title: input.title,
            category: input.category,
            engagementId: input.engagementId,
          },
          { file: input.file },
        ),
        { timeout: UPLOAD_TIMEOUT_MS },
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: documentKeys.all }),
  });
}

export function useUploadVersion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) =>
      sendData<VaultDocument>(
        "post",
        `/documents/${id}/versions`,
        toFormData({}, { file }),
        { timeout: UPLOAD_TIMEOUT_MS },
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: documentKeys.all }),
  });
}

export function useDeleteDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/documents/${id}`);
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: documentKeys.all }),
  });
}

/** Files are private: fetch through the authenticated API, then save the blob. */
export async function downloadDocument(doc: {
  _id: string;
  title: string;
  latest?: { originalName?: string };
}) {
  const { data } = await api.get<Blob>(`/documents/${doc._id}/download`, {
    responseType: "blob",
    timeout: UPLOAD_TIMEOUT_MS,
  });
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = doc.latest?.originalName || doc.title;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
