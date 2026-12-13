"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { getData, sendData } from "@/lib/http";

/**
 * DocuSign signing (ADR-0004). Identical copies live in the bookkeeper and
 * business-owner apps.
 */
export type SigningMethod = "typed" | "docusign";

/** `GET /engagement/signing-mode`: which signing UI the API expects. */
export function useSigningMode() {
  const authed = useSession().status === "authenticated";
  return useQuery({
    queryKey: ["signing-mode"],
    queryFn: () =>
      getData<{ method: SigningMethod }>("/engagement/signing-mode"),
    enabled: authed,
    staleTime: 5 * 60_000,
  });
}

/**
 * DocuSign sends signers to a docusign.net / docusign.com page. Refuse anything
 * else so a tampered response can never become an open redirect.
 */
export function safeSigningUrl(url: unknown): string | null {
  if (typeof url !== "string") return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    const ok =
      parsed.protocol === "https:" &&
      !parsed.username &&
      !parsed.password &&
      (host === "docusign.net" ||
        host.endsWith(".docusign.net") ||
        host === "docusign.com" ||
        host.endsWith(".docusign.com"));
    return ok ? parsed.toString() : null;
  } catch {
    return null;
  }
}

/** `POST /docusign/engagement/:id/sign-url`: the one-time signing session URL. */
export function useDocusignSignUrl(id: string) {
  return useMutation({
    mutationFn: () =>
      sendData<{ url: string }>("post", `/docusign/engagement/${id}/sign-url`),
  });
}

/** `POST /docusign/engagement/:id/sync`: read the signature status back from DocuSign. */
export function useDocusignSync(id: string, onSynced: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      sendData<{ status?: string; signed: string[] }>(
        "post",
        `/docusign/engagement/${id}/sync`,
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries();
      onSynced();
    },
  });
}

/** What DocuSign's `event` return parameter means for the signer. */
export function returnMessage(event: string | null): {
  tone: "success" | "info" | "error";
  text: string;
} | null {
  switch (event) {
    case "signing_complete":
      return {
        tone: "success",
        text: "Thank you — your signature was recorded.",
      };
    case "cancel":
      return {
        tone: "info",
        text: "You left before signing. You can sign whenever you are ready.",
      };
    case "decline":
      return {
        tone: "info",
        text: "You declined to sign in DocuSign. The contract is still open.",
      };
    case "session_timeout":
    case "ttl_expired":
      return {
        tone: "info",
        text: "The signing session expired. Start signing again.",
      };
    case "exception":
    case "fax_pending":
      return {
        tone: "error",
        text: "DocuSign reported a problem. Please try signing again.",
      };
    default:
      return null;
  }
}
