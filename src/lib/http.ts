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
      | { message?: unknown; errorSources?: { message?: unknown }[] }
      | undefined;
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

export function getErrorStatus(error: unknown) {
  return isAxiosError(error) ? error.response?.status : undefined;
}
