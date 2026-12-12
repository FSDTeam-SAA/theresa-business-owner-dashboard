"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { api } from "@/lib/api";
import { getData, sendData } from "@/lib/http";

export type ShortlistItem = { bookkeeperId: string; savedAt?: string };
const KEY = ["shortlist"] as const;

export function useShortlist(enabled = true) {
  const { status } = useSession();
  return useQuery({
    queryKey: KEY,
    queryFn: () => getData<ShortlistItem[]>("/shortlist"),
    enabled: enabled && status === "authenticated",
    staleTime: 60_000,
  });
}

/** Saves the bookkeeper, or takes them off the shortlist when `saved` is true. */
export function useToggleShortlist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, saved }: { id: string; saved: boolean }) => {
      const url = `/shortlist/${encodeURIComponent(id)}`;
      if (saved) await api.request({ method: "DELETE", url });
      else await sendData("post", url);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
