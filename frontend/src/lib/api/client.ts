const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: unknown
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined | null>;
}

/**
 * Reusable typed API client using HttpOnly cookie sessions (`credentials: "include"`)
 * and `X-Requested-With` CSRF protection header — zero JWT exposure to localStorage.
 */
export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<{ data: T; meta?: Record<string, unknown> }> {
  const url = new URL(`${API_BASE_URL}${path}`);

  if (options.params) {
    for (const [key, value] of Object.entries(options.params)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "X-Requested-With": "XMLHttpRequest",
  };

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      method: options.method ?? "GET",
      headers,
      credentials: "include",
      ...(options.body !== undefined
        ? { body: JSON.stringify(options.body) }
        : {}),
    });
  } catch {
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      "Unable to reach the server. Please verify the backend API is running."
    );
  }

  const json = await response.json().catch(() => null);

  if (!response.ok || !json?.success) {
    const errObj = json?.error;
    throw new ApiError(
      response.status,
      errObj?.code ?? "REQUEST_FAILED",
      errObj?.message ?? `Request failed with status ${response.status}`,
      errObj?.details
    );
  }

  return {
    data: json.data as T,
    meta: json.meta as Record<string, unknown> | undefined,
  };
}
