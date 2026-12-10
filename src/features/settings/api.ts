"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { sendData } from "@/lib/http";
import { queryKeys } from "@/lib/query-keys";
import type { BusinessProfile, CurrentUser } from "@/types/domain";
import { isEmptyPatch, type ProfilePatch } from "./utils";

export type SaveProfileInput = { patch: ProfilePatch; logo?: File | null };

export function uploadLogo(file: File) {
  const body = new FormData();
  body.append("profilePicture", file);
  // Uploads can take longer than the client-wide 10s timeout.
  return sendData<CurrentUser>("put", "/user/profile", body, { timeout: 60_000 });
}

/**
 * Saves the changed business fields, then the new logo (if any). The caches
 * are refreshed even when the second step fails, since the first one landed.
 */
export function useSaveProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ patch, logo }: SaveProfileInput) => {
      if (!isEmptyPatch(patch))
        await sendData<BusinessProfile>("patch", "/businesswoner/profile/me", patch);
      if (logo) await uploadLogo(logo);
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.currentUser }),
        queryClient.invalidateQueries({ queryKey: queryKeys.businessProfile }),
        queryClient.invalidateQueries({ queryKey: queryKeys.overview }),
      ]),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (input: { oldPassword: string; newPassword: string }) =>
      sendData<unknown>("post", "/auth/change-password", input),
  });
}
