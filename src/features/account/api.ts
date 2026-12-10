"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { getData, getErrorStatus } from "@/lib/http";
import { queryKeys } from "@/lib/query-keys";
import type { BusinessProfile, CurrentUser } from "@/types/domain";

export function fetchCurrentUser() {
  return getData<CurrentUser>("/user/profile");
}

/** The business owner's intake application, or `null` before it is submitted. */
export async function fetchBusinessProfile() {
  try {
    return await getData<BusinessProfile>("/businesswoner/profile/me");
  } catch (error) {
    if (getErrorStatus(error) === 404) return null;
    throw error;
  }
}

export function useCurrentUser() {
  const { status } = useSession();
  return useQuery({
    queryKey: queryKeys.currentUser,
    queryFn: fetchCurrentUser,
    enabled: status === "authenticated",
    staleTime: 5 * 60_000,
  });
}

export function useBusinessProfile() {
  const { status } = useSession();
  return useQuery({
    queryKey: queryKeys.businessProfile,
    queryFn: fetchBusinessProfile,
    enabled: status === "authenticated",
    staleTime: 60_000,
  });
}
