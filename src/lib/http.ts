import { isAxiosError, type AxiosRequestConfig } from "axios";
import { api } from "@/lib/api";

/** Pagination block returned by list endpoints (`meta`). */
export type PageMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages?: number;
};

/** Every backend JSON response is wrapped by the API's UtilsInterceptor. */
export type ApiEnvelope<T, M = PageMeta> = {
  statusCode: number;
  success: boolean;
  message: string | null;
  meta?: M;
  data: T;
};

export type Paginated<T> = { data: T[]; meta: PageMeta };

export type ListParams = {
  page?: number;
  limit?: number;
  searchTerm?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
};

/** Drops empty values so the backend never filters on `searchTerm=""`. */
export function cleanParams(params: object = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== "",
    ),
  );
}

export async function getData<T>(url: string, config?: AxiosRequestConfig) {
  const { data } = await api.get<ApiEnvelope<T>>(url, config);
  return data.data;
}

export async function getPage<T>(
  url: string,
  params?: ListParams,
): Promise<Paginated<T>> {
  const { data } = await api.get<ApiEnvelope<T[]>>(url, {
    params: cleanParams(params),
  });
  const page = params?.page ?? 1;
  const limit = params?.limit ?? 10;
  return {
    data: data.data ?? [],
    meta: data.meta ?? { page, limit, total: data.data?.length ?? 0 },
  };
}

export async function sendData<T>(
  method: "post" | "patch" | "put",
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
) {
  const { data } = await api.request<ApiEnvelope<T>>({
    method,
    url,
    data: body,
    ...config,
  });
  return data.data;
}

/** Reads the backend's user-facing error message (GlobalExceptionFilter). */
export function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
) {
  if (isAxiosError(error)) {
    if (!error.response) return "Unable to connect. Please try again.";
    const body = error.response.data as
      { message?: unknown; errorSources?: { message?: unknown }[] } | undefined;
    const detail = body?.errorSources?.find(
      (source) => typeof source.message === "string" && source.message,
    )?.message;
    if (typeof body?.message === "string" && body.message) {
      return typeof detail === "string" && detail !== body.message
        ? `${body.message}: ${detail}`
        : body.message;
    }
  }
  return fallback;
}

/** The first `errorSources[].message` (e.g. an external service's own reason). */
export function getErrorDetail(error: unknown): string | undefined {
  if (!isAxiosError(error)) return undefined;
  const sources = (
    error.response?.data as
      { errorSources?: { message?: unknown }[] } | undefined
  )?.errorSources;
  const first = sources?.find(
    (s) => typeof s.message === "string" && s.message,
  );
  return typeof first?.message === "string" ? first.message : undefined;
}

export function getErrorStatus(error: unknown) {
  return isAxiosError(error) ? error.response?.status : undefined;
}

/** AI endpoints (CV generate/refine, assessment submit) take up to ~45 s server-side. */
export const AI_REQUEST_TIMEOUT_MS = 60_000;

/** Stable backend error code (e.g. EMAIL_NOT_VERIFIED, RECAPTCHA_FAILED), if any. */
export function getErrorCode(error: unknown): string | undefined {
  if (!isAxiosError(error)) return undefined;
  const code = (error.response?.data as { code?: unknown } | undefined)?.code;
  return typeof code === "string" ? code : undefined;
}

/**
 * Maps backend validation errors (`errorSources[].path`) onto form fields.
 * Returns true when at least one field error was set, so callers can skip a
 * generic toast. Only paths listed in `fields` are applied.
 */
export function applyServerErrors<F extends string>(
  error: unknown,
  setError: (field: F, error: { type: string; message: string }) => void,
  fields: readonly F[],
): boolean {
  if (!isAxiosError(error)) return false;
  const sources = (
    error.response?.data as
      { errorSources?: { path?: unknown; message?: unknown }[] } | undefined
  )?.errorSources;
  let applied = false;
  for (const source of sources ?? []) {
    const field = fields.find((name) => name === source.path);
    if (field && typeof source.message === "string" && source.message) {
      setError(field, { type: "server", message: source.message });
      applied = true;
    }
  }
  return applied;
}

/**
 * Builds multipart bodies the way the API expects: arrays/objects as JSON
 * strings, files appended under their field name (repeat for multiple files,
 * in the same order as the matching JSON array).
 */
export function toFormData(
  fields: Record<string, unknown>,
  files: Record<string, File | Blob | (File | Blob)[] | null | undefined> = {},
): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null) continue;
    form.append(
      key,
      typeof value === "object" && !(value instanceof Date)
        ? JSON.stringify(value)
        : value instanceof Date
          ? value.toISOString()
          : String(value),
    );
  }
  for (const [key, value] of Object.entries(files)) {
    for (const file of Array.isArray(value) ? value : value ? [value] : [])
      form.append(key, file);
  }
  return form;
}
