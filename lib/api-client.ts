/** Browser-side fetch wrapper: attaches the mocked-auth header and unwraps errors. */
import { USER_HEADER } from "@/lib/auth-header";

export class ApiClientError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  formData?: FormData;
  signal?: AbortSignal;
}

export async function apiFetch<T>(
  path: string,
  userId: number | null,
  { method = "GET", body, formData, signal }: RequestOptions = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  if (userId !== null) headers[USER_HEADER] = String(userId);
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers,
      body: formData ?? (body === undefined ? undefined : JSON.stringify(body)),
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiClientError(0, "Network error. Check your connection and try again.");
  }

  if (response.status === 204) return undefined as T;

  // A crashed route can return HTML, so failures must not assume JSON.
  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      (payload as { error?: string } | null)?.error ??
      `Request failed with status ${response.status}.`;
    throw new ApiClientError(response.status, message);
  }
  return payload as T;
}
