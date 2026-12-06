export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

/** Error raised for any non-2xx response or network failure. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export interface RequestOptions extends Omit<RequestInit, "body"> {
  token?: string | null;
  /** Plain objects are sent as JSON; FormData is sent as multipart. */
  body?: unknown;
}

interface DomainErrorBody {
  error?: string;
  message?: string;
  detail?: unknown;
}

const NETWORK_ERROR_MESSAGE =
  "We could not reach the HAKI 360 service. Check your connection and try again.";

function messageFromBody(status: number, body: DomainErrorBody | null): string {
  if (body?.message) return body.message;
  // FastAPI request validation errors: { detail: [{ msg, loc }] }
  if (Array.isArray(body?.detail) && body.detail.length > 0) {
    const first = body.detail[0] as { msg?: string };
    if (first?.msg) return first.msg;
  }
  if (typeof body?.detail === "string") return body.detail;
  return `Request failed with status ${status}`;
}

function codeFromStatus(status: number, body: DomainErrorBody | null): string {
  if (body?.error) return body.error;
  if (status === 422) return "validation_error";
  return "http_error";
}

export async function apiFetch<T>(
  path: string,
  { token, body, headers, ...init }: RequestOptions = {},
): Promise<T> {
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  const finalHeaders = new Headers(headers);
  finalHeaders.set("Accept", "application/json");
  if (body !== undefined && !isForm) {
    finalHeaders.set("Content-Type", "application/json");
  }
  if (token) {
    finalHeaders.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: finalHeaders,
      body:
        body === undefined
          ? undefined
          : isForm
            ? (body as FormData)
            : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "network_error", NETWORK_ERROR_MESSAGE);
  }

  if (!response.ok) {
    const errorBody = (await response
      .json()
      .catch(() => null)) as DomainErrorBody | null;
    throw new ApiError(
      response.status,
      codeFromStatus(response.status, errorBody),
      messageFromBody(response.status, errorBody),
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}
