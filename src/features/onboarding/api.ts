"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { sendData } from "@/lib/http";
import { queryKeys } from "@/lib/query-keys";
import { recaptchaHeaders } from "@/lib/recaptcha";
import type { BusinessProfile } from "@/types/domain";
import type { ApplicationPayload } from "./schema";

/** One application per user: the API has a unique index on `userId`. */
export async function submitApplication(payload: ApplicationPayload) {
  return sendData<BusinessProfile>("post", "/businesswoner", payload, {
    headers: await recaptchaHeaders("business_intake"),
  });
}

export function useSubmitApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: submitApplication,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.businessProfile });
      void queryClient.invalidateQueries({ queryKey: queryKeys.overview });
    },
  });
}
