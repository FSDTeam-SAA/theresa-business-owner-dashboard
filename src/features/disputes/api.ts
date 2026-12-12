"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { getData, sendData } from "@/lib/http";

export type Dispute = {
  _id: string;
  status: "open" | "under_review" | "resolved";
  reason: string;
  createdAt: string;
  engagementId?:
    { _id?: string; projectTitle?: string; status?: string } | string;
  thread?: {
    _id?: string;
    role: string;
    text: string;
    at: string;
    authorId?: { firstName?: string; lastName?: string } | string;
  }[];
  resolution?: { note?: string; refunded: boolean };
};

const KEY = ["disputes"] as const;

export function useMyDisputes() {
  const { status } = useSession();
  return useQuery({
    queryKey: [...KEY, "me"],
    queryFn: () => getData<Dispute[]>("/disputes/me"),
    enabled: status === "authenticated",
  });
}

export function useDispute(id: string | null) {
  return useQuery({
    queryKey: [...KEY, id],
    queryFn: () => getData<Dispute>(`/disputes/${id}`),
    enabled: !!id,
    refetchInterval: 15_000,
    refetchIntervalInBackground: false,
  });
}

export function useOpenDispute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { engagementId: string; reason: string }) =>
      sendData<Dispute>("post", "/disputes", input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDisputeMessage(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (text: string) =>
      sendData<Dispute>("post", `/disputes/${id}/messages`, { text }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
